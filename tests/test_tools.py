"""Unit tests for ToolRegistry, @tools.action decorator, sensitive_data, and safety guards."""

from __future__ import annotations

from pathlib import Path
from typing import Any

import pytest

from webpilot.browser import BrowserConfig, BrowserSession, DomainSecurityError
from webpilot.dom import DOMElementNode, DOMState
from webpilot.tools import (
    ActionResult,
    ToolRegistry,
    detect_irreversible_action,
    mask_sensitive_data,
    substitute_sensitive_data,
)

FIXTURE_HTML_PATH = Path(__file__).resolve().parent / "fixtures" / "test_shop.html"


def test_builtin_actions_registered() -> None:
    """ToolRegistry should register all 12 required built-in actions by default."""
    registry = ToolRegistry()
    expected = {
        "go_to_url",
        "click_element",
        "input_text",
        "scroll",
        "send_keys",
        "switch_tab",
        "open_tab",
        "close_tab",
        "extract_content",
        "go_back",
        "wait",
        "done",
    }
    assert expected.issubset(set(registry.actions.keys()))
    prompt_desc = registry.get_prompt_description()
    for name in expected:
        assert name in prompt_desc


@pytest.mark.asyncio
async def test_custom_action_decorator_sync_and_async() -> None:
    """Users can register custom actions with @tools.action(description=...)."""
    tools = ToolRegistry(register_defaults=False)

    @tools.action(description="Compute discounted price for an item.")
    async def calculate_discount(price: float, discount_pct: float = 10.0) -> str:
        final = price * (1.0 - discount_pct / 100.0)
        return f"Discounted: ${final:.2f}"

    assert "calculate_discount" in tools.actions

    # Execute custom action without needing a launched browser
    dummy_session = BrowserSession()
    result = await tools.execute(
        "calculate_discount",
        {"price": 200.0, "discount_pct": 15.0},
        browser=dummy_session,
    )
    assert result.success is True
    assert result.extracted_content == "Discounted: $170.00"


def test_sensitive_data_substitution_and_masking() -> None:
    """Secrets should only be substituted at execution time and masked in logs/history."""
    secrets = {
        "api_password": "SuperSecretValue!99",
        "https://shop.local": {"card_pin": "8842"},
    }

    raw_params = {
        "index": 3,
        "text": "Login with <secret>api_password</secret> and pin {{card_pin}}",
    }

    substituted = substitute_sensitive_data(
        raw_params,
        sensitive_data=secrets,
        current_url="https://shop.local/checkout",
    )
    assert substituted["text"] == "Login with SuperSecretValue!99 and pin 8842"

    masked = mask_sensitive_data(substituted, sensitive_data=secrets)
    assert "SuperSecretValue!99" not in masked["text"]
    assert "8842" not in masked["text"]
    assert "<secret>api_password</secret>" in masked["text"]
    assert "<secret>card_pin</secret>" in masked["text"]


@pytest.mark.asyncio
async def test_irreversible_action_requires_confirmation() -> None:
    """Clicking a 'Buy Now' or 'Delete Account' element should trigger confirmation guard."""
    dom_state = DOMState(
        url="https://shop.local",
        elements=[
            DOMElementNode(index=1, tag="button", text="Send Inquiry"),
            DOMElementNode(index=2, tag="button", text="Buy Now ($1,899.00)"),
            DOMElementNode(index=3, tag="button", text="Delete Account Permanently"),
        ],
    )
    dom_state.selector_map = {el.index: el for el in dom_state.elements}

    assert detect_irreversible_action("click_element", {"index": 1}, dom_state) is None
    assert detect_irreversible_action("click_element", {"index": 2}, dom_state) is not None
    assert detect_irreversible_action("click_element", {"index": 3}, dom_state) is not None

    tools = ToolRegistry()
    dummy_browser = BrowserSession()

    # Without approval callback (or when callback returns False), risky click is blocked
    denied_res = await tools.execute(
        "click_element",
        {"index": 2},
        browser=dummy_browser,
        dom_state=dom_state,
        require_confirmation=True,
        confirmation_callback=lambda name, params, reason: False,
    )
    assert denied_res.success is False
    assert "cancelled by safety confirmation guard" in (denied_res.error or "")


def test_domain_allow_and_block_lists() -> None:
    """BrowserSession should enforce domain allow-lists and block-lists."""
    session = BrowserSession(
        BrowserConfig(
            allowed_domains=["example.com", "*.github.com"],
            blocked_domains=["evil.example.com", "malware.org"],
        )
    )

    assert session.is_url_allowed("https://example.com/products") is True
    assert session.is_url_allowed("https://sub.example.com/page") is True
    assert session.is_url_allowed("https://api.github.com/repos") is True
    assert session.is_url_allowed("https://evil.example.com/phish") is False
    assert session.is_url_allowed("https://malware.org") is False
    assert session.is_url_allowed("https://unlisted-domain.net") is False

    with pytest.raises(DomainSecurityError):
        session.ensure_url_allowed("https://evil.example.com/login")
