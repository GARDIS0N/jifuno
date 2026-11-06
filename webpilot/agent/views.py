"""Pydantic models for Agent output, step records, and execution history."""

from __future__ import annotations

import json
import time
from pathlib import Path
from typing import Any, Generic, TypeVar

from pydantic import BaseModel, Field, model_validator

from webpilot.llm.views import LLMUsage
from webpilot.tools.views import ActionResult

OutT = TypeVar("OutT", bound=BaseModel)


class ActionInvocation(BaseModel):
    """Represents a single tool call chosen by the LLM."""

    action: str = Field(
        ..., description="Registered action name (e.g. 'go_to_url', 'click_element', 'done')."
    )
    params: dict[str, Any] = Field(
        default_factory=dict,
        description="Dictionary of parameters for the action.",
    )

    @model_validator(mode="before")
    @classmethod
    def _normalize_action_shape(cls, data: Any) -> Any:
        if isinstance(data, dict):
            if "action" in data:
                if "params" not in data:
                    rest = {k: v for k, v in data.items() if k != "action"}
                    return {"action": data["action"], "params": rest}
                return data
            # Support browser-use shorthand {"click_element": {"index": 1}}
            if len(data) == 1:
                act_name, act_params = next(iter(data.items()))
                if isinstance(act_params, dict):
                    return {"action": act_name, "params": act_params}
                return {"action": act_name, "params": {}}
        return data


class AgentOutput(BaseModel):
    """Structured reasoning and action plan emitted by the LLM on each step."""

    evaluation_previous_goal: str = Field(
        default="",
        description="Assessment of whether the previous step achieved its intended goal.",
    )
    memory: str = Field(
        default="",
        description="Important facts, extracted values, or state to remember across steps.",
    )
    thought: str = Field(
        default="",
        description="Concise reasoning about the current page and what to do next.",
    )
    next_goal: str = Field(
        default="",
        description="Immediate objective for the actions in this step.",
    )
    actions: list[ActionInvocation] = Field(
        ...,
        min_length=1,
        description="List of 1 to 3 actions to execute sequentially.",
    )

    @model_validator(mode="before")
    @classmethod
    def _normalize_actions_field(cls, data: Any) -> Any:
        if isinstance(data, dict):
            if "actions" not in data and "action" in data:
                single = data.pop("action")
                data["actions"] = [single] if not isinstance(single, list) else single
        return data


class AgentStepRecord(BaseModel):
    """Chronological record of a single agent observation-decision-execution step."""

    step_number: int
    url: str = ""
    title: str = ""
    thought: str = ""
    evaluation_previous_goal: str = ""
    memory: str = ""
    next_goal: str = ""
    actions: list[ActionInvocation] = Field(default_factory=list)
    results: list[ActionResult] = Field(default_factory=list)
    usage: LLMUsage = Field(default_factory=LLMUsage)
    timestamp: float = Field(default_factory=time.time)


class AgentHistory(BaseModel, Generic[OutT]):
    """Complete execution history returned by Agent.run() and Agent.load_and_rerun()."""

    task: str = ""
    steps: list[AgentStepRecord] = Field(default_factory=list)
    extracted_content: list[str] = Field(default_factory=list)
    errors: list[str] = Field(default_factory=list)
    final_text: str | None = None
    structured_output: Any | None = None
    total_usage: LLMUsage = Field(default_factory=LLMUsage)

    def add_step(self, step: AgentStepRecord) -> None:
        """Append a completed step and update aggregated extracted_content, errors, and token usage."""
        self.steps.append(step)
        self.total_usage.prompt_tokens += step.usage.prompt_tokens
        self.total_usage.completion_tokens += step.usage.completion_tokens
        self.total_usage.total_tokens += step.usage.total_tokens

        for res in step.results:
            if res.extracted_content:
                self.extracted_content.append(res.extracted_content)
            if res.error:
                self.errors.append(res.error)
            if res.is_done and res.extracted_content is not None:
                self.final_text = res.extracted_content

    def is_done(self) -> bool:
        """Return True if any step executed a terminal 'done' action."""
        return any(r.is_done for step in self.steps for r in step.results)

    def is_successful(self) -> bool:
        """Return True if the run finished with a successful 'done' action."""
        for step in reversed(self.steps):
            for res in reversed(step.results):
                if res.is_done:
                    return res.success
        return False

    def urls(self) -> list[str]:
        """Return the list of URLs visited across all steps."""
        return [s.url for s in self.steps if s.url]

    def final_result(self) -> OutT | str | None:
        """Return the validated structured output model (if configured) or final result text."""
        if self.structured_output is not None:
            return self.structured_output  # type: ignore[no-any-return]
        if self.final_text is not None:
            return self.final_text
        if self.extracted_content:
            return self.extracted_content[-1]
        return None

    def save(self, path: str | Path) -> Path:
        """Serialize the AgentHistory to a JSON file."""
        target = Path(path)
        target.parent.mkdir(parents=True, exist_ok=True)
        payload = self.model_dump(exclude={"structured_output"})
        if isinstance(self.structured_output, BaseModel):
            payload["structured_output"] = self.structured_output.model_dump()
        elif self.structured_output is not None:
            payload["structured_output"] = self.structured_output
        target.write_text(json.dumps(payload, indent=2, ensure_ascii=False), encoding="utf-8")
        return target

    @classmethod
    def load(cls, path: str | Path) -> AgentHistory[Any]:
        """Load an AgentHistory instance from a JSON file."""
        target = Path(path)
        data = json.loads(target.read_text(encoding="utf-8"))
        return cls.model_validate(data)
