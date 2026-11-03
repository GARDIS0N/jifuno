"""WebPilot: Open-source AI browser agent powered by Playwright, Pydantic v2, and LLMs."""

from webpilot.agent import (
    ActionInvocation,
    Agent,
    AgentHistory,
    AgentOutput,
    AgentStepRecord,
)
from webpilot.browser import (
    BrowserConfig,
    BrowserSession,
    DomainSecurityError,
    ScrollInfo,
    TabInfo,
)
from webpilot.dom import DOMElementNode, DOMExtractor, DOMState
from webpilot.llm import (
    AnthropicChatModel,
    ChatMessage,
    ChatModel,
    GeminiChatModel,
    LLMResponse,
    LLMUsage,
    OllamaChatModel,
    OpenAIChatModel,
    create_chat_model,
)
from webpilot.tools import ActionResult, ToolRegistry, Tools

__version__ = "0.1.0"

__all__ = [
    "ActionInvocation",
    "ActionResult",
    "Agent",
    "AgentHistory",
    "AgentOutput",
    "AgentStepRecord",
    "AnthropicChatModel",
    "BrowserConfig",
    "BrowserSession",
    "ChatMessage",
    "ChatModel",
    "DOMElementNode",
    "DOMExtractor",
    "DOMState",
    "DomainSecurityError",
    "GeminiChatModel",
    "LLMResponse",
    "LLMUsage",
    "OllamaChatModel",
    "OpenAIChatModel",
    "ScrollInfo",
    "TabInfo",
    "ToolRegistry",
    "Tools",
    "__version__",
    "create_chat_model",
]
