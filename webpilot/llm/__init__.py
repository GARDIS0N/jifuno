"""LLM provider abstraction and adapters for WebPilot."""

from webpilot.llm.adapters import (
    AnthropicChatModel,
    GeminiChatModel,
    OllamaChatModel,
    OpenAIChatModel,
    create_chat_model,
)
from webpilot.llm.base import (
    ChatModel,
    append_schema_instruction,
    extract_json_object,
    parse_structured_output,
)
from webpilot.llm.views import ChatMessage, LLMResponse, LLMUsage, MessageRole

__all__ = [
    "AnthropicChatModel",
    "ChatMessage",
    "ChatModel",
    "GeminiChatModel",
    "LLMResponse",
    "LLMUsage",
    "MessageRole",
    "OllamaChatModel",
    "OpenAIChatModel",
    "append_schema_instruction",
    "create_chat_model",
    "extract_json_object",
    "parse_structured_output",
]
