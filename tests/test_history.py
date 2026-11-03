"""Unit and replay tests for AgentHistory, save_history, and load_and_rerun."""

from __future__ import annotations

from pathlib import Path

import pytest

from webpilot.agent import ActionInvocation, Agent, AgentHistory, AgentStepRecord
from webpilot.browser import BrowserConfig, BrowserSession
from webpilot.tools import ActionResult

FIXTURE_HTML_PATH = Path(__file__).resolve().parent / "fixtures" / "test_shop.html"


def test_save_history_masks_sensitive_data(tmp_path: Path) -> None:
    """save_history should write step records to JSON while scrubbing any secret values."""
    agent = Agent(
        task="Log in to store",
        sensitive_data={"my_secret_token": "ULTRA_CONFIDENTIAL_TOKEN_9000"},
    )
    agent.history.add_step(
        AgentStepRecord(
            step_number=1,
            url="https://shop.local",
            thought="Entering ULTRA_CONFIDENTIAL_TOKEN_9000 into field",
            actions=[
                ActionInvocation(
                    action="input_text",
                    params={"index": 5, "text": "ULTRA_CONFIDENTIAL_TOKEN_9000"},
                )
            ],
            results=[
                ActionResult(
                    action_name="input_text",
                    params={"index": 5, "text": "<secret>my_secret_token</secret>"},
                    success=True,
                    extracted_content="Typed ULTRA_CONFIDENTIAL_TOKEN_9000",
                )
            ],
        )
    )

    history_file = tmp_path / "run_history.json"
    saved_path = agent.save_history(history_file)
    raw_content = saved_path.read_text(encoding="utf-8")

    assert "ULTRA_CONFIDENTIAL_TOKEN_9000" not in raw_content
    assert "<secret>my_secret_token</secret>" in raw_content

    loaded = AgentHistory.load(saved_path)
    assert len(loaded.steps) == 1
    assert loaded.steps[0].actions[0].params["text"] == "<secret>my_secret_token</secret>"


@pytest.mark.asyncio
async def test_load_and_rerun_replays_without_llm_and_substitutes_variables(tmp_path: Path) -> None:
    """load_and_rerun should replay saved steps with variable substitution and zero LLM calls."""
    fixture_uri = FIXTURE_HTML_PATH.as_uri()
    saved_history = AgentHistory(
        task="Submit inquiry for {{buyer_name}}",
        steps=[
            AgentStepRecord(
                step_number=1,
                url="about:blank",
                thought="Navigate to fixture store",
                actions=[ActionInvocation(action="go_to_url", params={"url": fixture_uri})],
                results=[ActionResult(action_name="go_to_url", success=True)],
            ),
            AgentStepRecord(
                step_number=2,
                url=fixture_uri,
                thought="Fill form using template variables and secret placeholder",
                actions=[
                    ActionInvocation(
                        action="input_text",
                        params={"index": 3, "text": "{{buyer_name}}"},
                    ),
                    ActionInvocation(
                        action="input_text",
                        params={"index": 4, "text": "{{buyer_email}}"},
                    ),
                    ActionInvocation(
                        action="input_text",
                        params={"index": 5, "text": "<secret>access_code</secret>"},
                    ),
                    ActionInvocation(
                        action="click_element",
                        params={"index": 7},
                    ),
                ],
                results=[],
            ),
            AgentStepRecord(
                step_number=3,
                url=fixture_uri,
                thought="Complete replay",
                actions=[
                    ActionInvocation(
                        action="done",
                        params={"text": "Replayed inquiry for {{buyer_name}}", "success": True},
                    )
                ],
                results=[],
            ),
        ],
    )

    history_path = tmp_path / "saved_inquiry.json"
    saved_history.save(history_path)

    async with BrowserSession(BrowserConfig(headless=True)) as browser:
        # Notice llm=None: load_and_rerun must never call the LLM
        agent = Agent(
            browser=browser,
            llm=None,
            sensitive_data={"access_code": "SECRET-CODE-777"},
        )
        replayed = await agent.load_and_rerun(
            history_path,
            variables={
                "buyer_name": "Grace Hopper",
                "buyer_email": "grace@navy.mil",
            },
        )

        page = await browser.get_current_page()
        banner_text = await page.locator("#inquiry-result").inner_text()

    assert replayed.is_done() is True
    assert replayed.is_successful() is True
    assert replayed.final_result() == "Replayed inquiry for Grace Hopper"
    assert "Grace Hopper (grace@navy.mil)" in banner_text
    assert "[CodeVerified=YES]" in banner_text
