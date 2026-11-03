"""System prompt and step observation formatting for the WebPilot Agent."""

from __future__ import annotations

import json
from typing import Any

from pydantic import BaseModel

from webpilot.browser.views import TabInfo
from webpilot.dom.views import DOMState
from webpilot.tools.service import ToolRegistry, flatten_sensitive_data

BASE_SYSTEM_PROMPT = """You are WebPilot, an autonomous AI browser agent that completes plain-English tasks by controlling a real browser.

At each step you receive:
1. The current URL, page title, and open browser tabs.
2. A numbered list of visible interactive elements in the format `[index] <tag attrs>text</tag>`.
3. Visible page text and scroll position indicators.
4. Outcomes of your previous actions.

Rules:
- Always output valid JSON matching the required AgentOutput schema.
- Reference interactive elements strictly by their integer `index` from the current step's list.
- You may return 1 to 3 sequential actions in `actions`. If an action navigates or significantly changes the page (like `go_to_url` or submitting a form), make it the last action in the step so you can observe the updated DOM next.
- Never invent URLs or element indices that do not exist.
- When the task is complete, call the `done` action with the final answer in `text` (and `success=true`).
"""


def build_system_prompt(
    tools: ToolRegistry,
    extend_system_message: str | None = None,
    sensitive_data: dict[str, Any] | None = None,
    output_model: type[BaseModel] | None = None,
) -> str:
    """Build the complete system prompt for the Agent."""
    parts: list[str] = [BASE_SYSTEM_PROMPT.strip(), "", tools.get_prompt_description()]

    secrets = flatten_sensitive_data(sensitive_data)
    if secrets:
        placeholder_list = ", ".join(f"<secret>{k}</secret>" for k in secrets.keys())
        parts.append(
            "\nSensitive Data Placeholders:\n"
            f"Available secret placeholders: {placeholder_list}\n"
            "When typing or using any of these credentials, pass the placeholder tag "
            "(e.g. `<secret>key</secret>`) in the action parameters. It will be substituted "
            "at execution time."
        )

    if output_model is not None:
        schema_str = json.dumps(output_model.model_json_schema(), indent=2)
        parts.append(
            "\nStructured Output Requirement:\n"
            "When calling the `done` action, its `text` parameter MUST be a valid JSON string "
            f"conforming to this schema ({output_model.__name__}):\n{schema_str}"
        )

    if extend_system_message and extend_system_message.strip():
        parts.append(f"\nAdditional Custom Instructions:\n{extend_system_message.strip()}")

    return "\n".join(parts)


def build_step_observation_prompt(
    task: str,
    step_number: int,
    max_steps: int,
    dom_state: DOMState,
    tabs: list[TabInfo],
    recent_action_summary: str = "",
) -> str:
    """Format the current browser observation into a compact user message for the LLM."""
    tab_lines = [
        f"  [{t.tab_id}]{'*' if t.is_active else ''} {t.title or '(untitled)'} - {t.url}"
        for t in tabs
    ]
    tabs_str = "\n".join(tab_lines) if tab_lines else "  [0]* (current tab)"

    sections: list[str] = [
        f"Task: {task}",
        f"Step: {step_number} / {max_steps}",
        f"Current URL: {dom_state.url}",
        f"Page Title: {dom_state.title}",
        f"Open Tabs:\n{tabs_str}",
    ]

    if recent_action_summary:
        sections.append(f"Previous Step Results:\n{recent_action_summary}")

    sections.append(dom_state.to_compact_text())
    sections.append(
        "\nDecide the next action(s) and respond with JSON matching AgentOutput."
    )
    return "\n\n".join(sections)
