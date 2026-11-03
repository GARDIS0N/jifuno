"""LLM provider adapters for OpenAI, Anthropic, Google Gemini, and Ollama."""

from __future__ import annotations

import json
import os
from typing import Any, TypeVar

import httpx
from dotenv import load_dotenv
from pydantic import BaseModel

from webpilot.llm.base import ChatModel, append_schema_instruction, parse_structured_output
from webpilot.llm.views import ChatMessage, LLMResponse, LLMUsage

T = TypeVar("T", bound=BaseModel)


class OpenAIChatModel(ChatModel):
    """Adapter for OpenAI and OpenAI-compatible chat completion APIs."""

    provider = "openai"

    def __init__(
        self,
        model: str = "gpt-4o",
        api_key: str | None = None,
        base_url: str | None = None,
        temperature: float = 0.0,
    ) -> None:
        super().__init__(model=model, temperature=temperature)
        self._api_key = api_key or os.getenv("OPENAI_API_KEY", "")
        self._base_url = base_url or os.getenv("OPENAI_BASE_URL")

    async def ainvoke(
        self,
        messages: list[ChatMessage],
        response_model: type[T] | None = None,
    ) -> LLMResponse[T]:
        """Call OpenAI Chat Completions with optional JSON schema structured output."""
        from openai import AsyncOpenAI

        if not self._api_key:
            raise ValueError("OPENAI_API_KEY is not set.")

        effective_messages = (
            append_schema_instruction(messages, response_model)
            if response_model is not None
            else messages
        )

        api_messages: list[dict[str, Any]] = []
        for msg in effective_messages:
            if msg.image_b64 and msg.role == "user":
                api_messages.append(
                    {
                        "role": msg.role,
                        "content": [
                            {"type": "text", "text": msg.content},
                            {
                                "type": "image_url",
                                "image_url": {
                                    "url": f"data:{msg.image_media_type};base64,{msg.image_b64}"
                                },
                            },
                        ],
                    }
                )
            else:
                api_messages.append({"role": msg.role, "content": msg.content})

        client = AsyncOpenAI(api_key=self._api_key, base_url=self._base_url)
        kwargs: dict[str, Any] = {
            "model": self.model,
            "messages": api_messages,
            "temperature": self.temperature,
        }
        if response_model is not None:
            kwargs["response_format"] = {"type": "json_object"}

        completion = await client.chat.completions.create(**kwargs)
        content = completion.choices[0].message.content or ""
        usage_obj = completion.usage
        usage = LLMUsage(
            prompt_tokens=getattr(usage_obj, "prompt_tokens", 0) or 0,
            completion_tokens=getattr(usage_obj, "completion_tokens", 0) or 0,
            total_tokens=getattr(usage_obj, "total_tokens", 0) or 0,
        )

        parsed: T | None = None
        if response_model is not None:
            parsed = parse_structured_output(content, response_model)

        return LLMResponse(
            content=content,
            parsed=parsed,
            usage=usage,
            provider=self.provider,
            model=self.model,
            raw_response=completion,
        )


class AnthropicChatModel(ChatModel):
    """Adapter for Anthropic Claude Messages API with tool-based structured output."""

    provider = "anthropic"

    def __init__(
        self,
        model: str = "claude-3-5-sonnet-latest",
        api_key: str | None = None,
        max_tokens: int = 4096,
        temperature: float = 0.0,
    ) -> None:
        super().__init__(model=model, temperature=temperature)
        self._api_key = api_key or os.getenv("ANTHROPIC_API_KEY", "")
        self.max_tokens = max_tokens

    async def ainvoke(
        self,
        messages: list[ChatMessage],
        response_model: type[T] | None = None,
    ) -> LLMResponse[T]:
        """Call Anthropic Messages API, using forced tool_choice when a response_model is requested."""
        from anthropic import AsyncAnthropic

        if not self._api_key:
            raise ValueError("ANTHROPIC_API_KEY is not set.")

        system_parts: list[str] = []
        convo_messages: list[dict[str, Any]] = []

        for msg in messages:
            if msg.role == "system":
                system_parts.append(msg.content)
                continue

            if msg.image_b64 and msg.role == "user":
                convo_messages.append(
                    {
                        "role": "user",
                        "content": [
                            {
                                "type": "image",
                                "source": {
                                    "type": "base64",
                                    "media_type": msg.image_media_type,
                                    "data": msg.image_b64,
                                },
                            },
                            {"type": "text", "text": msg.content},
                        ],
                    }
                )
            else:
                convo_messages.append({"role": msg.role, "content": msg.content})

        if not convo_messages:
            convo_messages.append({"role": "user", "content": "Proceed."})

        client = AsyncAnthropic(api_key=self._api_key)
        kwargs: dict[str, Any] = {
            "model": self.model,
            "max_tokens": self.max_tokens,
            "temperature": self.temperature,
            "messages": convo_messages,
        }
        if system_parts:
            kwargs["system"] = "\n\n".join(system_parts)

        if response_model is not None:
            schema = response_model.model_json_schema()
            kwargs["tools"] = [
                {
                    "name": "structured_output",
                    "description": "Emit structured output matching the schema.",
                    "input_schema": schema,
                }
            ]
            kwargs["tool_choice"] = {"type": "tool", "name": "structured_output"}

        resp = await client.messages.create(**kwargs)
        usage = LLMUsage(
            prompt_tokens=getattr(resp.usage, "input_tokens", 0) or 0,
            completion_tokens=getattr(resp.usage, "output_tokens", 0) or 0,
            total_tokens=(getattr(resp.usage, "input_tokens", 0) or 0)
            + (getattr(resp.usage, "output_tokens", 0) or 0),
        )

        content = ""
        parsed: T | None = None
        for block in resp.content:
            b_type = getattr(block, "type", None)
            if b_type == "tool_use" and response_model is not None:
                tool_input = getattr(block, "input", {})
                content = json.dumps(tool_input)
                parsed = parse_structured_output(tool_input, response_model)
                break
            elif b_type == "text":
                content += getattr(block, "text", "")

        if response_model is not None and parsed is None:
            parsed = parse_structured_output(content, response_model)

        return LLMResponse(
            content=content,
            parsed=parsed,
            usage=usage,
            provider=self.provider,
            model=self.model,
            raw_response=resp,
        )


class GeminiChatModel(ChatModel):
    """Adapter for Google Gemini models supporting multimodal vision and JSON schema output."""

    provider = "gemini"

    def __init__(
        self,
        model: str = "gemini-2.5-flash",
        api_key: str | None = None,
        temperature: float = 0.0,
    ) -> None:
        super().__init__(model=model, temperature=temperature)
        self._api_key = (
            api_key
            or os.getenv("GEMINI_API_KEY")
            or os.getenv("GOOGLE_API_KEY")
            or ""
        )

    async def ainvoke(
        self,
        messages: list[ChatMessage],
        response_model: type[T] | None = None,
    ) -> LLMResponse[T]:
        """Call Google Gemini generateContent endpoint with structured JSON output support."""
        if not self._api_key:
            raise ValueError("GEMINI_API_KEY (or GOOGLE_API_KEY) is not set.")

        effective_messages = (
            append_schema_instruction(messages, response_model)
            if response_model is not None
            else messages
        )

        system_parts: list[str] = []
        contents: list[dict[str, Any]] = []

        for msg in effective_messages:
            if msg.role == "system":
                system_parts.append(msg.content)
                continue

            role = "model" if msg.role == "assistant" else "user"
            parts: list[dict[str, Any]] = [{"text": msg.content}]
            if msg.image_b64 and role == "user":
                parts.append(
                    {
                        "inline_data": {
                            "mime_type": msg.image_media_type,
                            "data": msg.image_b64,
                        }
                    }
                )
            contents.append({"role": role, "parts": parts})

        if not contents:
            contents.append({"role": "user", "parts": [{"text": "Proceed."}]})

        generation_config: dict[str, Any] = {
            "temperature": self.temperature,
        }
        if response_model is not None:
            generation_config["responseMimeType"] = "application/json"

        payload: dict[str, Any] = {
            "contents": contents,
            "generationConfig": generation_config,
        }
        if system_parts:
            payload["systemInstruction"] = {
                "parts": [{"text": "\n\n".join(system_parts)}]
            }

        model_name = self.model.removeprefix("models/")
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model_name}:generateContent"

        async with httpx.AsyncClient(timeout=60.0) as client:
            resp = await client.post(
                url,
                params={"key": self._api_key},
                json=payload,
            )
            resp.raise_for_status()
            data = resp.json()

        candidates = data.get("candidates", [])
        content = ""
        if candidates:
            parts = candidates[0].get("content", {}).get("parts", [])
            content = "".join(p.get("text", "") for p in parts)

        usage_meta = data.get("usageMetadata", {})
        usage = LLMUsage(
            prompt_tokens=int(usage_meta.get("promptTokenCount", 0)),
            completion_tokens=int(usage_meta.get("candidatesTokenCount", 0)),
            total_tokens=int(usage_meta.get("totalTokenCount", 0)),
        )

        parsed: T | None = None
        if response_model is not None:
            parsed = parse_structured_output(content, response_model)

        return LLMResponse(
            content=content,
            parsed=parsed,
            usage=usage,
            provider=self.provider,
            model=self.model,
            raw_response=data,
        )


class OllamaChatModel(ChatModel):
    """Adapter for local Ollama models via /api/chat with native JSON schema format support."""

    provider = "ollama"

    def __init__(
        self,
        model: str = "llama3.2",
        base_url: str | None = None,
        temperature: float = 0.0,
    ) -> None:
        super().__init__(model=model, temperature=temperature)
        self._base_url = (
            base_url
            or os.getenv("OLLAMA_BASE_URL")
            or os.getenv("OLLAMA_HOST")
            or "http://localhost:11434"
        ).rstrip("/")

    async def ainvoke(
        self,
        messages: list[ChatMessage],
        response_model: type[T] | None = None,
    ) -> LLMResponse[T]:
        """Call Ollama /api/chat with structured JSON schema output."""
        effective_messages = (
            append_schema_instruction(messages, response_model)
            if response_model is not None
            else messages
        )

        ollama_messages: list[dict[str, Any]] = []
        for msg in effective_messages:
            entry: dict[str, Any] = {"role": msg.role, "content": msg.content}
            if msg.image_b64:
                entry["images"] = [msg.image_b64]
            ollama_messages.append(entry)

        payload: dict[str, Any] = {
            "model": self.model,
            "messages": ollama_messages,
            "stream": False,
            "options": {"temperature": self.temperature},
        }
        if response_model is not None:
            payload["format"] = response_model.model_json_schema()

        async with httpx.AsyncClient(timeout=120.0) as client:
            resp = await client.post(f"{self._base_url}/api/chat", json=payload)
            resp.raise_for_status()
            data = resp.json()

        content = data.get("message", {}).get("content", "")
        prompt_tokens = int(data.get("prompt_eval_count", 0))
        completion_tokens = int(data.get("eval_count", 0))
        usage = LLMUsage(
            prompt_tokens=prompt_tokens,
            completion_tokens=completion_tokens,
            total_tokens=prompt_tokens + completion_tokens,
        )

        parsed: T | None = None
        if response_model is not None:
            parsed = parse_structured_output(content, response_model)

        return LLMResponse(
            content=content,
            parsed=parsed,
            usage=usage,
            provider=self.provider,
            model=self.model,
            raw_response=data,
        )


def create_chat_model(
    provider: str | None = None,
    model: str | None = None,
    temperature: float = 0.0,
    **kwargs: Any,
) -> ChatModel:
    """Create a ChatModel adapter from explicit arguments or environment variables."""
    load_dotenv(".env", override=False)
    load_dotenv(".env.local", override=False)

    env_provider = os.getenv("WEBPILOT_LLM_PROVIDER") or os.getenv("LLM_PROVIDER")
    env_model = os.getenv("WEBPILOT_LLM_MODEL") or os.getenv("LLM_MODEL")

    chosen_model = model or env_model or ""
    chosen_provider = (provider or env_provider or "").strip().lower()

    if "/" in chosen_model and not chosen_provider:
        prefix, rest = chosen_model.split("/", 1)
        if prefix.lower() in ("openai", "anthropic", "gemini", "google", "ollama"):
            chosen_provider = prefix.lower()
            chosen_model = rest

    if not chosen_provider:
        m_low = chosen_model.lower()
        if m_low.startswith(("gpt-", "o1", "o3", "o4")):
            chosen_provider = "openai"
        elif m_low.startswith("claude-"):
            chosen_provider = "anthropic"
        elif m_low.startswith("gemini-"):
            chosen_provider = "gemini"
        elif os.getenv("OPENAI_API_KEY"):
            chosen_provider = "openai"
        elif os.getenv("ANTHROPIC_API_KEY"):
            chosen_provider = "anthropic"
        elif os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY"):
            chosen_provider = "gemini"
        else:
            chosen_provider = "ollama"

    if chosen_provider in ("google", "gemini"):
        return GeminiChatModel(
            model=chosen_model or "gemini-2.5-flash",
            temperature=temperature,
            **kwargs,
        )
    if chosen_provider == "openai":
        return OpenAIChatModel(
            model=chosen_model or "gpt-4o",
            temperature=temperature,
            **kwargs,
        )
    if chosen_provider in ("anthropic", "claude"):
        return AnthropicChatModel(
            model=chosen_model or "claude-3-5-sonnet-latest",
            temperature=temperature,
            **kwargs,
        )
    if chosen_provider == "ollama":
        return OllamaChatModel(
            model=chosen_model or "llama3.2",
            temperature=temperature,
            **kwargs,
        )

    raise ValueError(
        f"Unsupported LLM provider '{chosen_provider}'. "
        "Supported providers: openai, anthropic, gemini, ollama."
    )
