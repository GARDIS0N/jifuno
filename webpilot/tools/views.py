"""Pydantic models for WebPilot tools, action parameters, and action execution results."""

from __future__ import annotations

from typing import Any, Literal

from pydantic import BaseModel, Field


class ActionResult(BaseModel):
    """Outcome of executing a single browser or agent tool action."""

    action_name: str = ""
    params: dict[str, Any] = Field(default_factory=dict)
    success: bool = True
    is_done: bool = False
    extracted_content: str | None = None
    error: str | None = None
    include_in_memory: bool = True


class GoToUrlParams(BaseModel):
    """Parameters for the go_to_url action."""

    url: str = Field(..., description="The destination URL to navigate to.")


class ClickElementParams(BaseModel):
    """Parameters for the click_element action."""

    index: int = Field(..., description="The numeric [index] of the interactive element to click.")


class InputTextParams(BaseModel):
    """Parameters for the input_text action."""

    index: int = Field(
        ..., description="The numeric [index] of the input, textarea, or select element."
    )
    text: str = Field(
        ...,
        description="Text to enter (supports <secret>key</secret> placeholders for sensitive_data).",
    )
    clear: bool = Field(default=True, description="Whether to clear existing field text first.")
    press_enter: bool = Field(default=False, description="Whether to press Enter after typing.")


class ScrollParams(BaseModel):
    """Parameters for the scroll action."""

    direction: Literal["up", "down", "left", "right"] = Field(
        default="down",
        description="Scroll direction: up, down, left, or right.",
    )
    amount: int = Field(default=600, description="Number of pixels to scroll.")


class SendKeysParams(BaseModel):
    """Parameters for the send_keys action."""

    keys: str = Field(
        ...,
        description="Keyboard key or shortcut to press (e.g. 'Enter', 'Escape', 'Tab', 'Control+a').",
    )


class SwitchTabParams(BaseModel):
    """Parameters for the switch_tab action."""

    tab_id: int = Field(..., description="Zero-based integer tab_id to switch to.")


class OpenTabParams(BaseModel):
    """Parameters for the open_tab action."""

    url: str | None = Field(default=None, description="Optional URL to open in the new tab.")


class CloseTabParams(BaseModel):
    """Parameters for the close_tab action."""

    tab_id: int | None = Field(
        default=None,
        description="Optional tab_id to close; closes the active tab if omitted.",
    )


class ExtractContentParams(BaseModel):
    """Parameters for the extract_content action."""

    goal: str = Field(
        default="Extract main content from the current page",
        description="Specific information or structure to extract from the current page.",
    )


class GoBackParams(BaseModel):
    """Parameters for the go_back action."""


class WaitParams(BaseModel):
    """Parameters for the wait action."""

    seconds: float = Field(default=2.0, ge=0.0, le=30.0, description="Seconds to pause execution.")


class DoneParams(BaseModel):
    """Parameters for the done action indicating task completion."""

    text: str = Field(
        ...,
        description="Final answer or JSON string satisfying the user's task.",
    )
    success: bool = Field(
        default=True,
        description="True if the task was completed successfully, False otherwise.",
    )
    data: dict[str, Any] | None = Field(
        default=None,
        description="Optional structured dictionary output when returning structured data.",
    )
