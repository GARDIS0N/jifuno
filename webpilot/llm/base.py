"""Provider-agnostic ChatModel interface and JSON schema validation utilities."""

from __future__ import annotations

import json
import re
from abc import ABC, abstractmethod
from typing import Any, TypeVar

from pydantic import BaseModel

from webpilot.llm.views import ChatMessage, LLMResponse

T = TypeVar("T", bound=BaseModel)

_CODE_FENCE_RE = re.compile(r"```(?:json)?\s*([\s\S]*?)```", re.IGNORECASE)


def extract_json_object(raw_text: str) -> str:
    """Extract a JSON object or array string from raw LLM text or markdown code fences."""
    cleaned = raw_text.strip()
    match = _CODE_FENCE_RE.search(cleaned)
    if match:
        cleaned = match.group(1).strip()

    if cleaned.startswith(("{", "[")):
        return cleaned

    # Locate outermost JSON braces if surrounded by prose
    first_brace = cleaned.find("{")
    last_brace = cleaned.rfind("}")
    if first_brace != -1 and last_brace != -1 and last_brace > first_brace:
        return cleaned[first_brace : last_brace + 1]

    return cleaned


def parse_structured_output(raw_text: str | dict[str, Any], response_model: type[T]) -> T:
    """Validate raw JSON text or dictionary against a Pydantic v2 model class."""
    if isinstance(raw_text, dict):
        return response_model.model_validate(raw_text)
    json_str = extract_json_object(raw_text)
    try:
        return response_model.model_validate_json(json_str)
    except Exception:
        data = json.loads(json_str)
        return response_model.model_validate(data)


def append_schema_instruction(
    messages: list[ChatMessage],
    response_model: type[BaseModel],
) -> list[ChatMessage]:
    """Ensure the prompt explicitly includes the target Pydantic JSON schema."""
    schema_json = json.dumps(response_model.model_json_schema(), indent=2)
    instruction = (
        "\n\nYou MUST respond with valid JSON only (no markdown prose outside JSON) "
        f"matching this JSON Schema:\n{schema_json}"
    )
    updated = [m.model_copy(deep=True) for m in messages]
    for msg in updated:
        if msg.role == "system":
            if "matching this JSON Schema:" not in msg.content:
                msg.content += instruction
            return updated

    updated.insert(
        0,
        ChatMessage(
            role="system",
            content=f"Respond strictly with valid JSON.{instruction}",
        ),
    )
    return updated


class ChatModel(ABC):
    """Abstract base class for all LLM provider adapters in WebPilot."""

    provider: str = "base"
    model: str = ""
    temperature: float = 0.0

    def __init__(self, model: str, temperature: float = 0.0) -> None:
        self.model = model
        self.temperature = temperature

    @abstractmethod
    async def ainvoke(
        self,
        messages: list[ChatMessage],
        response_model: type[T] | None = None,
    ) -> LLMResponse[T]:
        """Send messages to the underlying LLM and optionally validate structured output."""

    async def generate_structured(
        self,
        messages: list[ChatMessage],
        response_model: type[T],
    ) -> T:
        """Invoke the LLM and return the validated Pydantic model instance."""
        response = await self.ainvoke(messages=messages, response_model=response_model)
        if response.parsed is not None:
            return response.parsed
        return parse_structured_output(response.content, response_model)

    def __repr__(self) -> str:
        return f"{self.__class__.__name__}(provider={self.provider!r}, model={self.model!r})"
