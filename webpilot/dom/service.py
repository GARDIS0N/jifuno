"""DOM extraction service for turning web pages into compact, LLM-friendly state."""

from __future__ import annotations

import base64
from html.parser import HTMLParser
from typing import Any

from playwright.async_api import Page

from webpilot.dom.views import KEY_ATTRIBUTES, DOMElementNode, DOMState

_JS_EXTRACT_DOM = """
() => {
    // Remove previous WebPilot markers
    document.querySelectorAll('[data-webpilot-id]').forEach(el => {
        el.removeAttribute('data-webpilot-id');
    });

    const INTERACTIVE_TAGS = new Set([
        'a', 'button', 'input', 'select', 'textarea', 'summary', 'details'
    ]);
    const INTERACTIVE_ROLES = new Set([
        'button', 'link', 'menuitem', 'tab', 'checkbox', 'radio',
        'switch', 'combobox', 'searchbox', 'textbox', 'option'
    ]);
    const KEY_ATTRS = [
        'id', 'name', 'type', 'placeholder', 'value', 'href', 'role',
        'aria-label', 'title', 'alt', 'checked', 'selected', 'disabled',
        'required', 'action', 'method'
    ];

    function isVisible(el) {
        if (!el || el.nodeType !== Node.ELEMENT_NODE) return false;
        if (el.hasAttribute('hidden')) return false;
        const ariaHidden = el.getAttribute('aria-hidden');
        if (ariaHidden === 'true') return false;

        const style = window.getComputedStyle(el);
        if (
            style.display === 'none' ||
            style.visibility === 'hidden' ||
            style.visibility === 'collapse' ||
            parseFloat(style.opacity || '1') === 0
        ) {
            return false;
        }

        const rect = el.getBoundingClientRect();
        if (rect.width <= 1 || rect.height <= 1) {
            return false;
        }
        return true;
    }

    function isInteractive(el) {
        const tag = el.tagName.toLowerCase();
        if (tag === 'input' && (el.getAttribute('type') || '').toLowerCase() === 'hidden') {
            return false;
        }
        if (INTERACTIVE_TAGS.has(tag)) {
            if (tag === 'a' && !el.hasAttribute('href') && !el.hasAttribute('onclick') && !el.getAttribute('role')) {
                return false;
            }
            return true;
        }
        const role = (el.getAttribute('role') || '').toLowerCase();
        if (INTERACTIVE_ROLES.has(role)) return true;
        if (el.hasAttribute('onclick')) return true;
        if (el.getAttribute('contenteditable') === 'true') return true;
        return false;
    }

    function getXPath(el) {
        if (el.id) {
            return `//*[@id="${el.id}"]`;
        }
        const parts = [];
        let cur = el;
        while (cur && cur.nodeType === Node.ELEMENT_NODE) {
            let ix = 1;
            let sib = cur.previousElementSibling;
            while (sib) {
                if (sib.tagName === cur.tagName) ix++;
                sib = sib.previousElementSibling;
            }
            const tag = cur.tagName.toLowerCase();
            parts.unshift(`${tag}[${ix}]`);
            cur = cur.parentElement;
        }
        return '/' + parts.join('/');
    }

    function getCssSelector(el, index) {
        if (el.id && /^[a-zA-Z][a-zA-Z0-9_-]*$/.test(el.id)) {
            return `#${el.id}`;
        }
        return `[data-webpilot-id="${index}"]`;
    }

    const elements = [];
    const allNodes = document.querySelectorAll('*');
    let counter = 0;
    const vh = window.innerHeight || document.documentElement.clientHeight || 800;
    const vw = window.innerWidth || document.documentElement.clientWidth || 1280;

    for (const el of allNodes) {
        if (!isInteractive(el) || !isVisible(el)) continue;

        counter += 1;
        const index = counter;
        el.setAttribute('data-webpilot-id', String(index));

        const tag = el.tagName.toLowerCase();
        const attrs = {};
        for (const attr of KEY_ATTRS) {
            if (el.hasAttribute(attr)) {
                const val = el.getAttribute(attr);
                if (val !== null && val !== '') {
                    attrs[attr] = String(val);
                } else if (attr === 'checked' || attr === 'disabled' || attr === 'required') {
                    attrs[attr] = 'true';
                }
            }
        }

        if ((tag === 'input' || tag === 'textarea' || tag === 'select') && 'value' in el) {
            const liveVal = el.value;
            if (liveVal !== undefined && liveVal !== null && String(liveVal) !== '') {
                attrs['value'] = String(liveVal);
            }
        }
        if (tag === 'input' && (el.type === 'checkbox' || el.type === 'radio')) {
            attrs['checked'] = el.checked ? 'true' : 'false';
        }
        if (tag === 'select') {
            const opts = Array.from(el.options || [])
                .slice(0, 15)
                .map(o => `${o.text.trim()}${o.value ? ' (' + o.value + ')' : ''}`)
                .filter(Boolean);
            if (opts.length > 0) {
                attrs['options'] = opts.join(' | ');
            }
        }

        let text = (el.innerText || el.textContent || '').replace(/\\s+/g, ' ').trim();
        if (!text && tag === 'input') {
            text = (el.getAttribute('value') || el.getAttribute('aria-label') || '').trim();
        }

        const rect = el.getBoundingClientRect();
        const inViewport = (
            rect.bottom >= 0 &&
            rect.right >= 0 &&
            rect.top <= vh &&
            rect.left <= vw
        );

        elements.push({
            index: index,
            tag: tag,
            text: text.slice(0, 200),
            attributes: attrs,
            xpath: getXPath(el),
            css_selector: getCssSelector(el, index),
            bounding_box: {
                x: Math.round(rect.x),
                y: Math.round(rect.y),
                width: Math.round(rect.width),
                height: Math.round(rect.height)
            },
            in_viewport: inViewport
        });
    }

    const scrollY = Math.round(window.scrollY || window.pageYOffset || 0);
    const totalH = Math.round(
        Math.max(
            document.body ? document.body.scrollHeight : 0,
            document.documentElement ? document.documentElement.scrollHeight : 0,
            vh
        )
    );
    const pixelsBelow = Math.max(0, totalH - (scrollY + vh));
    const pageText = document.body ? (document.body.innerText || '').trim() : '';

    return {
        url: window.location.href,
        title: document.title || '',
        elements: elements,
        page_text: pageText,
        pixels_above: scrollY,
        pixels_below: pixelsBelow
    };
}
"""


class _StaticHTMLDOMParser(HTMLParser):
    """Lightweight HTML parser fallback for extracting DOMState from raw HTML in unit tests."""

    INTERACTIVE_TAGS = {"a", "button", "input", "select", "textarea", "summary"}
    INTERACTIVE_ROLES = {
        "button",
        "link",
        "menuitem",
        "tab",
        "checkbox",
        "radio",
        "switch",
        "combobox",
        "searchbox",
        "textbox",
    }
    IGNORED_TAGS = {"script", "style", "noscript", "head", "meta", "link"}

    def __init__(self) -> None:
        super().__init__()
        self.title: str = ""
        self._in_title: bool = False
        self._ignored_depth: int = 0
        self._hidden_depth: int = 0
        self.elements: list[DOMElementNode] = []
        self._active_stack: list[dict[str, Any]] = []
        self._page_text_parts: list[str] = []
        self._counter: int = 0

    def _is_hidden_attrs(self, attr_dict: dict[str, str]) -> bool:
        if "hidden" in attr_dict:
            return True
        if attr_dict.get("aria-hidden", "").lower() == "true":
            return True
        style = attr_dict.get("style", "").lower().replace(" ", "")
        if "display:none" in style or "visibility:hidden" in style:
            return True
        return False

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        tag_l = tag.lower()
        attr_dict = {k.lower(): (v if v is not None else "true") for k, v in attrs}

        if tag_l == "title":
            self._in_title = True
            return

        if tag_l in self.IGNORED_TAGS:
            self._ignored_depth += 1
            return

        if self._ignored_depth > 0:
            return

        if self._hidden_depth > 0 or self._is_hidden_attrs(attr_dict):
            if tag_l not in ("input", "img", "br", "hr", "meta", "link"):
                self._hidden_depth += 1
            return

        # Capture <option> inside <select>
        if tag_l == "option" and self._active_stack and self._active_stack[-1]["tag"] == "select":
            self._active_stack[-1].setdefault("option_values", [])
            self._active_stack[-1]["in_option"] = True
            return

        is_interactive = False
        if tag_l == "input" and attr_dict.get("type", "").lower() == "hidden":
            is_interactive = False
        elif tag_l in self.INTERACTIVE_TAGS:
            if (
                tag_l == "a"
                and "href" not in attr_dict
                and "onclick" not in attr_dict
                and "role" not in attr_dict
            ):
                is_interactive = False
            else:
                is_interactive = True
        elif attr_dict.get("role", "").lower() in self.INTERACTIVE_ROLES or "onclick" in attr_dict:
            is_interactive = True

        if is_interactive:
            self._counter += 1
            filtered_attrs = {k: v for k, v in attr_dict.items() if k in KEY_ATTRIBUTES and v != ""}
            item: dict[str, Any] = {
                "index": self._counter,
                "tag": tag_l,
                "attributes": filtered_attrs,
                "text_parts": [],
                "option_values": [],
                "in_option": False,
            }
            if tag_l == "input":
                node = DOMElementNode(
                    index=item["index"],
                    tag=tag_l,
                    text=filtered_attrs.get("value", ""),
                    attributes=filtered_attrs,
                    css_selector=f"#{filtered_attrs['id']}"
                    if "id" in filtered_attrs
                    else f'[data-webpilot-id="{item["index"]}"]',
                )
                self.elements.append(node)
            else:
                self._active_stack.append(item)

    def handle_endtag(self, tag: str) -> None:
        tag_l = tag.lower()
        if tag_l == "title":
            self._in_title = False
            return

        if tag_l in self.IGNORED_TAGS and self._ignored_depth > 0:
            self._ignored_depth -= 1
            return

        if self._ignored_depth > 0:
            return

        if self._hidden_depth > 0:
            self._hidden_depth -= 1
            return

        if tag_l == "option" and self._active_stack and self._active_stack[-1]["tag"] == "select":
            self._active_stack[-1]["in_option"] = False
            return

        if self._active_stack and self._active_stack[-1]["tag"] == tag_l:
            item = self._active_stack.pop()
            attrs = dict(item["attributes"])
            if item["tag"] == "select" and item["option_values"]:
                attrs["options"] = " | ".join(item["option_values"])
            text = " ".join(" ".join(item["text_parts"]).split())
            node = DOMElementNode(
                index=item["index"],
                tag=item["tag"],
                text=text,
                attributes=attrs,
                css_selector=f"#{attrs['id']}"
                if "id" in attrs
                else f'[data-webpilot-id="{item["index"]}"]',
            )
            self.elements.append(node)

    def handle_data(self, data: str) -> None:
        if self._in_title:
            self.title += data.strip()
            return
        if self._ignored_depth > 0 or self._hidden_depth > 0:
            return
        cleaned = " ".join(data.split())
        if not cleaned:
            return
        self._page_text_parts.append(cleaned)
        if self._active_stack:
            top = self._active_stack[-1]
            if top["tag"] == "select" and top.get("in_option"):
                top["option_values"].append(cleaned)
            else:
                top["text_parts"].append(cleaned)


class DOMExtractor:
    """Extracts an LLM-friendly DOMState from a live Playwright Page or static HTML."""

    async def extract(self, page: Page, include_screenshot: bool = False) -> DOMState:
        """Extract visible interactive elements, page text, scroll metrics, and optional screenshot."""
        raw: dict[str, Any] = await page.evaluate(_JS_EXTRACT_DOM)
        elements = [DOMElementNode(**el) for el in raw.get("elements", [])]
        # Keep elements ordered by index
        elements.sort(key=lambda e: e.index)
        selector_map = {el.index: el for el in elements}

        screenshot_b64: str | None = None
        if include_screenshot:
            try:
                png_bytes = await page.screenshot(full_page=False, type="png")
                screenshot_b64 = base64.b64encode(png_bytes).decode("ascii")
            except Exception:
                screenshot_b64 = None

        return DOMState(
            url=raw.get("url", page.url),
            title=raw.get("title", ""),
            elements=elements,
            selector_map=selector_map,
            page_text=raw.get("page_text", ""),
            screenshot_b64=screenshot_b64,
            pixels_above=int(raw.get("pixels_above", 0)),
            pixels_below=int(raw.get("pixels_below", 0)),
        )

    def extract_from_html(
        self,
        html: str,
        url: str = "about:blank",
        title: str = "",
    ) -> DOMState:
        """Parse raw HTML into a DOMState without requiring a live browser instance."""
        parser = _StaticHTMLDOMParser()
        parser.feed(html)
        elements = sorted(parser.elements, key=lambda e: e.index)
        selector_map = {el.index: el for el in elements}
        return DOMState(
            url=url,
            title=title or parser.title,
            elements=elements,
            selector_map=selector_map,
            page_text="\n".join(parser._page_text_parts),
        )
