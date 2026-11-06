"""Mocked-LLM end-to-end Agent tests against a local test HTML page and MCP protocol tests."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any, TypeVar

import pytest
from pydantic import BaseModel

from webpilot.agent import ActionInvocation, Agent, AgentOutput
from webpilot.browser import BrowserConfig, BrowserSession
from webpilot.llm import ChatMessage, ChatModel, LLMResponse, LLMUsage, parse_structured_output
from webpilot.mcp_server import handle_mcp_jsonrpc_request

FIXTURE_HTML_PATH = Path(__file__).resolve().parent / "fixtures" / "test_shop.html"
T = TypeVar("T", bound=BaseModel)


class MockScriptedChatModel(ChatModel):
    """Deterministic scripted ChatModel for testing the full Agent loop offline."""

    provider = "mock"

    def __init__(
        self,
        scripted_outputs: list[AgentOutput | Exception],
        model: str = "mock-browser-v1",
    ) -> None:
        super().__init__(model=model, temperature=0.0)
        self._outputs = list(scripted_outputs)
        self.call_count = 0
        self.received_messages: list[list[ChatMessage]] = []

    async def ainvoke(
        self,
        messages: list[ChatMessage],
        response_model: type[T] | None = None,
    ) -> LLMResponse[T]:
        self.call_count += 1
        self.received_messages.append([m.model_copy(deep=True) for m in messages])

        if not self._outputs:
            fallback = AgentOutput(
                thought="No more scripted steps; finishing.",
                actions=[
                    ActionInvocation(action="done", params={"text": "Finished", "success": True})
                ],
            )
            raw_json = fallback.model_dump_json()
        else:
            next_item = self._outputs.pop(0)
            if isinstance(next_item, Exception):
                raise next_item
            raw_json = next_item.model_dump_json()

        parsed: T | None = None
        if response_model is not None:
            parsed = parse_structured_output(raw_json, response_model)

        return LLMResponse(
            content=raw_json,
            parsed=parsed,
            usage=LLMUsage(prompt_tokens=100, completion_tokens=40, total_tokens=140),
            provider=self.provider,
            model=self.model,
        )


class LaptopPriceEntry(BaseModel):
    """Structured item for laptop price verification."""

    name: str
    price: str


class TopLaptopList(BaseModel):
    """Structured output model for top laptops."""

    laptops: list[LaptopPriceEntry]


@pytest.mark.asyncio
async def test_mocked_llm_end_to_end_agent_form_and_extraction() -> None:
    """Full end-to-end Agent loop against local HTML fixture with transient retry and structured output."""
    fixture_uri = FIXTURE_HTML_PATH.as_uri()

    expected_structured = TopLaptopList(
        laptops=[
            LaptopPriceEntry(name="AeroBook Ultra 14", price="$1,199.00"),
            LaptopPriceEntry(name="Pro Workstation 16", price="$1,899.00"),
            LaptopPriceEntry(name="CloudBook Air 13", price="$849.00"),
        ]
    )

    scripted_steps: list[AgentOutput | Exception] = [
        # Step 1: Navigate to the local test shop page
        AgentOutput(
            thought="Open the ApexTech Laptop Store test page.",
            next_goal="Navigate to the target URL.",
            actions=[ActionInvocation(action="go_to_url", params={"url": fixture_uri})],
        ),
        # Simulate a transient LLM network glitch on first attempt of Step 2 (Agent should retry automatically!)
        RuntimeError("Simulated transient 503 LLM timeout"),
        # Step 2 (retry succeeds): Fill customer inquiry form with secret placeholder & select option
        AgentOutput(
            evaluation_previous_goal="Successfully loaded ApexTech Laptop Store.",
            memory="Found 3 laptops on page: AeroBook Ultra 14 ($1,199.00), Pro Workstation 16 ($1,899.00), CloudBook Air 13 ($849.00).",
            thought="Fill the inquiry form using secret placeholder and click Send Inquiry.",
            next_goal="Submit customer inquiry and verify.",
            actions=[
                ActionInvocation(action="input_text", params={"index": 3, "text": "Ada Lovelace"}),
                ActionInvocation(
                    action="input_text",
                    params={"index": 4, "text": "<secret>user_email</secret>"},
                ),
                ActionInvocation(
                    action="input_text",
                    params={"index": 6, "text": "Pro Workstation 16"},
                ),
                ActionInvocation(action="click_element", params={"index": 7}),
            ],
        ),
        # Step 3: Return structured JSON output via done action
        AgentOutput(
            evaluation_previous_goal="Form submitted and confirmation message appeared.",
            memory="All 3 laptops extracted.",
            thought="Task is complete; emit structured output.",
            next_goal="Finish task.",
            actions=[
                ActionInvocation(
                    action="done",
                    params={
                        "text": expected_structured.model_dump_json(),
                        "success": True,
                    },
                )
            ],
        ),
    ]

    mock_llm = MockScriptedChatModel(scripted_steps)
    sensitive = {"user_email": "ada.lovelace@analytical.engine"}

    async with BrowserSession(BrowserConfig(headless=True)) as browser:
        agent = Agent(
            task="Find the price of the top 3 laptops and submit an inquiry.",
            llm=mock_llm,
            browser=browser,
            output_model=TopLaptopList,
            sensitive_data=sensitive,
            extend_system_message="Always verify form submission before finishing.",
            max_steps=10,
            llm_retries=2,
        )
        history = await agent.run()

        # Verify the secret was never sent in plaintext to the LLM
        for turn_msgs in mock_llm.received_messages:
            for msg in turn_msgs:
                assert "ada.lovelace@analytical.engine" not in msg.content

        # Verify the real secret WAS typed into the browser DOM
        page = await browser.get_current_page()
        confirmation_text = await page.locator("#inquiry-result").inner_text()
        assert "Ada Lovelace (ada.lovelace@analytical.engine)" in confirmation_text
        assert "Pro Workstation 16" in confirmation_text

    assert history.is_done() is True
    assert history.is_successful() is True
    assert len(history.steps) == 3

    final_model = history.final_result()
    assert isinstance(final_model, TopLaptopList)
    assert len(final_model.laptops) == 3
    assert final_model.laptops[0].name == "AeroBook Ultra 14"
    assert final_model.laptops[1].price == "$1,899.00"


@pytest.mark.asyncio
async def test_mcp_server_jsonrpc_tools_list_and_call() -> None:
    """MCP server should list webpilot_run_task and execute tasks via JSON-RPC."""
    init_resp = await handle_mcp_jsonrpc_request(
        {"jsonrpc": "2.0", "id": 1, "method": "initialize"}
    )
    assert init_resp is not None
    assert init_resp["result"]["serverInfo"]["name"] == "webpilot-mcp"

    list_resp = await handle_mcp_jsonrpc_request(
        {"jsonrpc": "2.0", "id": 2, "method": "tools/list"}
    )
    assert list_resp is not None
    tools = list_resp["result"]["tools"]
    assert any(t["name"] == "webpilot_run_task" for t in tools)

    async def fake_runner(**kwargs: Any) -> dict[str, Any]:
        return {
            "task": kwargs["task"],
            "success": True,
            "final_result": "82,400 stars",
            "steps_taken": 2,
            "extracted_content": ["82,400 stars"],
            "errors": [],
            "urls": ["https://github.com/browser-use/browser-use"],
        }

    call_resp = await handle_mcp_jsonrpc_request(
        {
            "jsonrpc": "2.0",
            "id": 3,
            "method": "tools/call",
            "params": {
                "name": "webpilot_run_task",
                "arguments": {"task": "Check repo stars"},
            },
        },
        task_runner=fake_runner,
    )
    assert call_resp is not None
    assert call_resp["result"]["isError"] is False
    payload = json.loads(call_resp["result"]["content"][0]["text"])
    assert payload["final_result"] == "82,400 stars"
