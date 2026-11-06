"""Main Agent loop implementation for WebPilot."""

from __future__ import annotations

import asyncio
import inspect
import json
import logging
import re
from collections.abc import Callable
from pathlib import Path
from typing import Any, Generic, TypeVar

from pydantic import BaseModel

from webpilot.agent.prompts import build_step_observation_prompt, build_system_prompt
from webpilot.agent.views import ActionInvocation, AgentHistory, AgentOutput, AgentStepRecord
from webpilot.browser.session import BrowserSession
from webpilot.browser.views import BrowserConfig, DomainSecurityError
from webpilot.dom.service import DOMExtractor
from webpilot.dom.views import DOMState
from webpilot.llm.adapters import create_chat_model
from webpilot.llm.base import ChatModel, parse_structured_output
from webpilot.llm.views import ChatMessage, LLMUsage
from webpilot.tools.service import (
    ConfirmationCallback,
    ToolRegistry,
    mask_sensitive_data,
)
from webpilot.tools.views import ActionResult

logger = logging.getLogger(__name__)

OutT = TypeVar("OutT", bound=BaseModel)


def _substitute_replay_variables(value: Any, variables: dict[str, str] | None) -> Any:
    """Substitute replay variables (e.g. {{var}}, {var}, <var>var</var>) into action parameters."""
    if not variables:
        return value

    if isinstance(value, str):
        updated = value
        for k, v in variables.items():
            updated = re.sub(rf"\{{\{{\s*{re.escape(k)}\s*\}}\}}", str(v), updated)
            updated = re.sub(rf"<var>{re.escape(k)}</var>", str(v), updated)
            updated = updated.replace(f"{{{k}}}", str(v))
        return updated

    if isinstance(value, dict):
        return {k: _substitute_replay_variables(v, variables) for k, v in value.items()}

    if isinstance(value, list):
        return [_substitute_replay_variables(v, variables) for v in value]

    return value


class Agent(Generic[OutT]):
    """Autonomous browser agent that observes DOM + screenshot, queries an LLM, and executes actions."""

    def __init__(
        self,
        task: str = "",
        llm: ChatModel | None = None,
        browser: BrowserSession | None = None,
        tools: ToolRegistry | None = None,
        max_steps: int = 25,
        max_failures: int = 3,
        max_history_messages: int = 10,
        use_vision: bool = False,
        output_model: type[OutT] | None = None,
        sensitive_data: dict[str, Any] | None = None,
        extend_system_message: str | None = None,
        allowed_domains: list[str] | None = None,
        blocked_domains: list[str] | None = None,
        require_confirmation: bool = True,
        confirmation_callback: ConfirmationCallback | None = None,
        step_callback: Callable[[AgentStepRecord], Any] | None = None,
        llm_retries: int = 2,
    ) -> None:
        self.task = task
        self.llm = llm
        self._owns_browser = browser is None
        if browser is not None:
            if allowed_domains is not None:
                browser.config.allowed_domains = list(allowed_domains)
            if blocked_domains is not None:
                browser.config.blocked_domains = list(blocked_domains)
            self.browser = browser
        else:
            self.browser = BrowserSession(
                BrowserConfig(
                    headless=True,
                    allowed_domains=list(allowed_domains or []),
                    blocked_domains=list(blocked_domains or []),
                )
            )

        self.tools = tools or ToolRegistry()
        self.dom_extractor = DOMExtractor()
        self.max_steps = max_steps
        self.max_failures = max_failures
        self.max_history_messages = max(2, max_history_messages)
        self.use_vision = use_vision
        self.output_model = output_model
        self.sensitive_data = sensitive_data or {}
        self.extend_system_message = extend_system_message
        self.require_confirmation = require_confirmation
        self.confirmation_callback = confirmation_callback
        self.step_callback = step_callback
        self.llm_retries = max(0, llm_retries)

        self.messages: list[ChatMessage] = []
        self.history: AgentHistory[OutT] = AgentHistory(task=task)

    def _ensure_llm(self) -> ChatModel:
        """Lazily initialize the ChatModel if none was injected."""
        if self.llm is None:
            self.llm = create_chat_model()
        return self.llm

    def _trim_messages(self) -> None:
        """Keep the system message plus the most recent conversation turns to prevent context bloat."""
        if not self.messages:
            return
        system_msg = self.messages[0] if self.messages[0].role == "system" else None
        conversation = self.messages[1:] if system_msg else self.messages

        # Strip heavy base64 screenshots from older user messages so only the latest turn holds image bytes
        for msg in conversation[:-1]:
            if msg.image_b64 is not None:
                msg.image_b64 = None

        if len(conversation) > self.max_history_messages:
            conversation = conversation[-self.max_history_messages :]

        self.messages = ([system_msg] if system_msg else []) + conversation

    async def _observe(self) -> DOMState:
        """Capture current DOM state and optional screenshot from the active page."""
        page = await self.browser.get_current_page()
        try:
            return await self.dom_extractor.extract(page, include_screenshot=self.use_vision)
        except Exception as exc:
            logger.debug("DOM extraction fallback due to error: %s", exc)
            return DOMState(url=page.url, title="")

    async def _query_llm_with_retry(self) -> tuple[AgentOutput, LLMUsage]:
        """Ask the LLM for the next AgentOutput with automatic retries on transient failures."""
        llm = self._ensure_llm()
        last_exc: Exception | None = None

        for attempt in range(self.llm_retries + 1):
            try:
                response = await llm.ainvoke(self.messages, response_model=AgentOutput)
                parsed = response.parsed or parse_structured_output(response.content, AgentOutput)
                return parsed, response.usage
            except Exception as exc:
                last_exc = exc
                if attempt < self.llm_retries:
                    await asyncio.sleep(0.25 * (attempt + 1))

        raise RuntimeError(
            f"LLM failed after {self.llm_retries + 1} attempts: {last_exc}"
        ) from last_exc

    def _format_last_results(self, results: list[ActionResult]) -> str:
        """Format the results of the previous step's actions for the next prompt."""
        if not results:
            return ""
        lines: list[str] = []
        for res in results:
            status = "SUCCESS" if res.success else "FAILED"
            detail = res.extracted_content or res.error or ""
            detail_clean = mask_sensitive_data(detail, self.sensitive_data)
            lines.append(f"- {res.action_name}({res.params}) -> {status}: {detail_clean}")
        return "\n".join(lines)

    async def _finalize_structured_output(self) -> None:
        """Validate or coerce the final result into self.output_model if requested."""
        if self.output_model is None:
            return

        candidate_text = self.history.final_text
        if not candidate_text and self.history.extracted_content:
            candidate_text = self.history.extracted_content[-1]

        if candidate_text:
            try:
                self.history.structured_output = parse_structured_output(
                    candidate_text,
                    self.output_model,
                )
                return
            except Exception:
                pass

        # Fallback: ask the LLM to format the gathered content into the output_model schema
        if self.llm is not None and (candidate_text or self.history.extracted_content):
            joined = "\n".join(self.history.extracted_content[-5:])
            try:
                structured = await self.llm.generate_structured(
                    [
                        ChatMessage(
                            role="system",
                            content="Convert the extracted browser findings into the requested JSON schema.",
                        ),
                        ChatMessage(
                            role="user",
                            content=f"Task: {self.task}\n\nExtracted findings:\n{joined}",
                        ),
                    ],
                    response_model=self.output_model,
                )
                self.history.structured_output = structured
                self.history.final_text = structured.model_dump_json()
            except Exception as exc:
                self.history.errors.append(
                    f"Failed to validate structured output as {self.output_model.__name__}: {exc}"
                )

    async def _notify_step(self, step_record: AgentStepRecord) -> None:
        """Invoke the optional step_callback for live CLI logging."""
        if self.step_callback is not None:
            out = self.step_callback(step_record)
            if inspect.isawaitable(out):
                await out

    async def run(self, max_steps: int | None = None) -> AgentHistory[OutT]:
        """Execute the main observe -> think -> act loop until done, max_steps, or max_failures."""
        effective_max_steps = max_steps if max_steps is not None else self.max_steps
        self.history = AgentHistory(task=self.task)

        system_prompt = build_system_prompt(
            tools=self.tools,
            extend_system_message=self.extend_system_message,
            sensitive_data=self.sensitive_data,
            output_model=self.output_model,
        )
        self.messages = [ChatMessage(role="system", content=system_prompt)]

        consecutive_failures = 0
        last_results: list[ActionResult] = []

        try:
            await self.browser.launch()

            for step_num in range(1, effective_max_steps + 1):
                dom_state = await self._observe()
                tabs = await self.browser.get_tabs()
                recent_summary = self._format_last_results(last_results)

                obs_text = build_step_observation_prompt(
                    task=self.task,
                    step_number=step_num,
                    max_steps=effective_max_steps,
                    dom_state=dom_state,
                    tabs=tabs,
                    recent_action_summary=recent_summary,
                )
                masked_obs_text = mask_sensitive_data(obs_text, self.sensitive_data)

                self.messages.append(
                    ChatMessage(
                        role="user",
                        content=masked_obs_text,
                        image_b64=dom_state.screenshot_b64 if self.use_vision else None,
                    )
                )
                self._trim_messages()

                try:
                    agent_output, step_usage = await self._query_llm_with_retry()
                except Exception as llm_exc:
                    consecutive_failures += 1
                    err_msg = mask_sensitive_data(str(llm_exc), self.sensitive_data)
                    fail_result = ActionResult(
                        action_name="llm_query",
                        success=False,
                        error=err_msg,
                    )
                    step_record = AgentStepRecord(
                        step_number=step_num,
                        url=dom_state.url,
                        title=dom_state.title,
                        thought=f"LLM error: {err_msg}",
                        results=[fail_result],
                    )
                    self.history.add_step(step_record)
                    await self._notify_step(step_record)
                    last_results = [fail_result]
                    if consecutive_failures >= self.max_failures:
                        break
                    continue

                # Record assistant response in conversation history with secrets masked
                assistant_json = mask_sensitive_data(
                    agent_output.model_dump_json(),
                    self.sensitive_data,
                )
                self.messages.append(ChatMessage(role="assistant", content=assistant_json))

                step_results: list[ActionResult] = []
                step_had_error = False

                for idx, invocation in enumerate(agent_output.actions):
                    if idx > 0 and invocation.action in ("click_element", "input_text"):
                        dom_state = await self._observe()

                    res = await self.tools.execute(
                        action_name=invocation.action,
                        params=invocation.params,
                        browser=self.browser,
                        dom_state=dom_state,
                        llm=self.llm,
                        sensitive_data=self.sensitive_data,
                        require_confirmation=self.require_confirmation,
                        confirmation_callback=self.confirmation_callback,
                    )
                    step_results.append(res)

                    if not res.success:
                        step_had_error = True

                    if res.is_done:
                        break

                    # If navigation occurred, stop executing remaining queued actions in this step
                    if invocation.action in (
                        "go_to_url",
                        "go_back",
                        "switch_tab",
                        "open_tab",
                        "close_tab",
                    ):
                        break

                if step_had_error and not any(r.success for r in step_results):
                    consecutive_failures += 1
                else:
                    consecutive_failures = 0

                masked_actions = [
                    ActionInvocation(
                        action=a.action,
                        params=mask_sensitive_data(a.params, self.sensitive_data),
                    )
                    for a in agent_output.actions[: len(step_results)]
                ]

                step_record = AgentStepRecord(
                    step_number=step_num,
                    url=dom_state.url,
                    title=dom_state.title,
                    thought=mask_sensitive_data(agent_output.thought, self.sensitive_data),
                    evaluation_previous_goal=mask_sensitive_data(
                        agent_output.evaluation_previous_goal, self.sensitive_data
                    ),
                    memory=mask_sensitive_data(agent_output.memory, self.sensitive_data),
                    next_goal=mask_sensitive_data(agent_output.next_goal, self.sensitive_data),
                    actions=masked_actions,
                    results=step_results,
                    usage=step_usage,
                )
                self.history.add_step(step_record)
                await self._notify_step(step_record)
                last_results = step_results

                if self.history.is_done():
                    break

                if consecutive_failures >= self.max_failures:
                    break

            await self._finalize_structured_output()
            return self.history
        finally:
            if self._owns_browser:
                await self.browser.close()

    def save_history(self, path: str | Path) -> Path:
        """Save the agent's execution history to a JSON file with sensitive_data masked."""
        target = Path(path)
        target.parent.mkdir(parents=True, exist_ok=True)
        raw_dict = self.history.model_dump(exclude={"structured_output"})
        if isinstance(self.history.structured_output, BaseModel):
            raw_dict["structured_output"] = self.history.structured_output.model_dump()
        elif self.history.structured_output is not None:
            raw_dict["structured_output"] = self.history.structured_output
        safe_dict = mask_sensitive_data(raw_dict, self.sensitive_data)
        target.write_text(json.dumps(safe_dict, indent=2, ensure_ascii=False), encoding="utf-8")
        return target

    async def load_and_rerun(
        self,
        path: str | Path,
        variables: dict[str, str] | None = None,
    ) -> AgentHistory[OutT]:
        """Load a saved history file and replay its actions without calling the LLM on every step."""
        saved = AgentHistory.load(path)
        replay_history: AgentHistory[OutT] = AgentHistory(task=saved.task or self.task)

        try:
            await self.browser.launch()

            for saved_step in saved.steps:
                dom_state = await self._observe()
                step_results: list[ActionResult] = []
                replayed_actions: list[ActionInvocation] = []

                for invocation in saved_step.actions:
                    if invocation.action in ("click_element", "input_text"):
                        dom_state = await self._observe()

                    substituted_params = _substitute_replay_variables(
                        invocation.params,
                        variables=variables,
                    )
                    replayed_inv = ActionInvocation(
                        action=invocation.action,
                        params=mask_sensitive_data(substituted_params, self.sensitive_data),
                    )
                    replayed_actions.append(replayed_inv)

                    res = await self.tools.execute(
                        action_name=invocation.action,
                        params=substituted_params,
                        browser=self.browser,
                        dom_state=dom_state,
                        llm=self.llm,
                        sensitive_data=self.sensitive_data,
                        require_confirmation=self.require_confirmation,
                        confirmation_callback=self.confirmation_callback,
                    )
                    step_results.append(res)
                    if res.is_done:
                        break

                step_record = AgentStepRecord(
                    step_number=saved_step.step_number,
                    url=dom_state.url,
                    title=dom_state.title,
                    thought=f"[REPLAY] {saved_step.thought}",
                    evaluation_previous_goal=saved_step.evaluation_previous_goal,
                    memory=saved_step.memory,
                    next_goal=saved_step.next_goal,
                    actions=replayed_actions,
                    results=step_results,
                    usage=LLMUsage(),
                )
                replay_history.add_step(step_record)
                await self._notify_step(step_record)

                if replay_history.is_done():
                    break

            self.history = replay_history
            await self._finalize_structured_output()
            return self.history
        finally:
            if self._owns_browser:
                await self.browser.close()


__all__ = [
    "ActionInvocation",
    "Agent",
    "AgentHistory",
    "AgentOutput",
    "AgentStepRecord",
    "DomainSecurityError",
]
