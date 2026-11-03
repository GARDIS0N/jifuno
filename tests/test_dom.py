"""Unit and integration tests for the WebPilot DOM extraction module."""

from __future__ import annotations

from pathlib import Path

import pytest

from webpilot.browser import BrowserConfig, BrowserSession
from webpilot.dom import DOMExtractor

FIXTURE_HTML_PATH = Path(__file__).resolve().parent / "fixtures" / "test_shop.html"


def test_static_html_dom_extraction_filters_hidden_and_indexes_elements() -> None:
    """DOMExtractor.extract_from_html should index visible interactive elements and skip hidden ones."""
    html = FIXTURE_HTML_PATH.read_text(encoding="utf-8")
    extractor = DOMExtractor()
    state = extractor.extract_from_html(html, url="https://shop.local/laptops")

    assert state.title == "ApexTech Laptop Store"
    assert len(state.elements) == 9  # 2 nav links + 3 inputs + 1 select + 3 buttons

    # Indices must be sequential 1..N
    indices = [el.index for el in state.elements]
    assert indices == list(range(1, len(state.elements) + 1))

    # Hidden input (csrf_token) must not appear
    names = [el.attributes.get("name") for el in state.elements]
    assert "csrf_token" not in names

    # Select element should capture option labels
    select_nodes = [el for el in state.elements if el.tag == "select"]
    assert len(select_nodes) == 1
    assert "Pro Workstation 16" in select_nodes[0].attributes.get("options", "")

    compact = state.to_compact_text()
    assert "[1] <a" in compact
    assert "AeroBook Ultra 14" in compact
    assert "$1,199.00" in compact


@pytest.mark.asyncio
async def test_live_playwright_dom_extraction_and_screenshot() -> None:
    """DOMExtractor.extract should extract visible DOM elements and optional base64 screenshot from Chromium."""
    extractor = DOMExtractor()
    async with BrowserSession(BrowserConfig(headless=True)) as session:
        await session.navigate(FIXTURE_HTML_PATH.as_uri())
        page = await session.get_current_page()

        state = await extractor.extract(page, include_screenshot=True)

        assert state.title == "ApexTech Laptop Store"
        assert state.screenshot_b64 is not None
        assert len(state.screenshot_b64) > 100

        # Ensure CSS display:none banner links/buttons were excluded
        texts = [el.text for el in state.elements]
        assert "Hidden Admin Link" not in texts
        assert "Invisible Button" not in texts
        assert "Home" in texts
        assert "Send Inquiry" in texts

        # Verify data-webpilot-id attributes were stamped on the live DOM
        first_node = state.get_element(1)
        assert first_node is not None
        stamped_count = await page.locator('[data-webpilot-id="1"]').count()
        assert stamped_count == 1
