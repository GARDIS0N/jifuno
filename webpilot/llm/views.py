"""Pydantic models for LLM messages, usage metrics, and structured responses."""

from __future__ import annotations

from typing import Any, Generic, Literal, TypeVar

from pydantic import BaseModel, Field

T = TypeVar("T", bound=BaseModel)

MessageRole = Literal["system", "user", "assistant"]


class ChatMessage(BaseModel):
    """A single chat message with optional base64 image attachment for vision models."""

    role: MessageRole
    content: str
    image_b64: str | None = None
    image_media_type: str = "image/png"


class LLMUsage(BaseModel):
    """Token usage statistics for an LLM invocation."""

    prompt_tokens: int = 0
    completion_tokens: int = 0
    total_tokens: int = 0


class LLMResponse(BaseModel, Generic[T]):
    """Normalized response returned by a ChatModel adapter."""

    content: str
    parsed: T | None = None
    usage: LLMUsage = Field(default_factory=LLMUsage)
    provider: str = ""
    model: str = ""
    raw_response: Any | None = Field(default=None, exclude=True)
