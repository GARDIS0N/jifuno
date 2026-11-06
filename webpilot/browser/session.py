"""Playwright BrowserSession wrapper for WebPilot."""

from __future__ import annotations

import asyncio
import base64
import fnmatch
import logging
from pathlib import Path
from typing import Literal
from urllib.parse import urlparse

from playwright.async_api import (
    Browser,
    BrowserContext,
    Locator,
    Page,
    Playwright,
    async_playwright,
)

from webpilot.browser.views import BrowserConfig, DomainSecurityError, ScrollInfo, TabInfo

logger = logging.getLogger(__name__)


def _normalize_domain_pattern(pattern: str) -> str:
    """Normalize a domain pattern or URL into a lowercase hostname pattern."""
    cleaned = pattern.strip().lower()
    if "://" in cleaned:
        parsed = urlparse(cleaned)
        cleaned = parsed.hostname or cleaned
    return cleaned.rstrip("/")


def _hostname_matches(hostname: str, pattern: str) -> bool:
    """Check whether a hostname matches a domain pattern (supports wildcards and subdomains)."""
    norm_host = hostname.strip().lower()
    norm_pat = _normalize_domain_pattern(pattern)
    if not norm_pat:
        return False
    if norm_pat.startswith("*."):
        base = norm_pat[2:]
        return norm_host == base or norm_host.endswith("." + base)
    if "*" in norm_pat or "?" in norm_pat:
        return fnmatch.fnmatch(norm_host, norm_pat)
    return norm_host == norm_pat or norm_host.endswith("." + norm_pat)


class BrowserSession:
    """High-level async wrapper around Playwright Chromium supporting tabs, profiles, and domain guards."""

    def __init__(self, config: BrowserConfig | None = None, **kwargs: object) -> None:
        """Initialize BrowserSession with optional BrowserConfig or keyword overrides."""
        if config is not None and kwargs:
            merged = config.model_dump()
            merged.update(kwargs)
            self.config = BrowserConfig(**merged)
        elif config is not None:
            self.config = config
        else:
            self.config = BrowserConfig(**kwargs)  # type: ignore[arg-type]

        self._playwright: Playwright | None = None
        self._browser: Browser | None = None
        self._context: BrowserContext | None = None
        self._active_page: Page | None = None

    async def __aenter__(self) -> BrowserSession:
        """Enter async context and launch the browser if not already running."""
        await self.launch()
        return self

    async def __aexit__(self, exc_type: object, exc_val: object, exc_tb: object) -> None:
        """Close the browser session on context exit."""
        await self.close()

    @property
    def is_running(self) -> bool:
        """Return True if the browser context is currently active."""
        return self._context is not None

    def is_url_allowed(self, url: str) -> bool:
        """Validate a URL against configured allowed_domains and blocked_domains."""
        if not url:
            return False

        parsed = urlparse(url)
        scheme = (parsed.scheme or "").lower()

        # Internal / local test schemes
        if scheme in ("about", "data", "blob"):
            return True

        if scheme == "file":
            if "file" in [d.lower() for d in self.config.blocked_domains]:
                return False
            return True

        hostname = (parsed.hostname or "").lower()
        if not hostname:
            return False

        for blocked in self.config.blocked_domains:
            if _hostname_matches(hostname, blocked):
                return False

        if self.config.allowed_domains:
            return any(
                _hostname_matches(hostname, allowed) for allowed in self.config.allowed_domains
            )

        return True

    def ensure_url_allowed(self, url: str) -> None:
        """Raise DomainSecurityError if the URL violates domain allow/block lists."""
        if not self.is_url_allowed(url):
            raise DomainSecurityError(
                f"Navigation to '{url}' blocked by domain safety policy "
                f"(allowed={self.config.allowed_domains}, blocked={self.config.blocked_domains})."
            )

    def _resolve_executable_path(self, chromium: object) -> str | None:
        """Return configured executable_path or fallback to system Chrome/Chromium if Playwright's bundle is absent."""
        if self.config.chrome_executable_path:
            return self.config.chrome_executable_path
        if self.config.channel:
            return None
        try:
            default_exec = getattr(chromium, "executable_path", None)
            if default_exec and Path(default_exec).exists():
                return None
        except Exception:
            pass

        candidates = (
            r"C:\Program Files\Google\Chrome\Application\chrome.exe",
            r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
            r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
            r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
            "/usr/bin/google-chrome",
            "/usr/bin/chromium",
            "/usr/bin/chromium-browser",
            "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
        )
        for candidate in candidates:
            if Path(candidate).exists():
                return candidate
        return None

    async def launch(self) -> Page:
        """Launch Playwright Chromium (or persistent Chrome profile) and return the active Page."""
        if (
            self._context is not None
            and self._active_page is not None
            and not self._active_page.is_closed()
        ):
            return self._active_page

        self._playwright = await async_playwright().start()
        chromium = self._playwright.chromium
        exec_path = self._resolve_executable_path(chromium)

        launch_args = [
            "--disable-blink-features=AutomationControlled",
            "--no-first-run",
            "--no-default-browser-check",
            *self.config.extra_chromium_args,
        ]
        viewport = {"width": self.config.viewport_width, "height": self.config.viewport_height}

        if self.config.user_data_dir:
            profile_dir = Path(self.config.user_data_dir).expanduser().resolve()
            profile_dir.mkdir(parents=True, exist_ok=True)
            self._context = await chromium.launch_persistent_context(
                user_data_dir=str(profile_dir),
                headless=self.config.headless,
                executable_path=exec_path,
                channel=self.config.channel,
                viewport=viewport,
                slow_mo=self.config.slow_mo_ms,
                args=launch_args,
            )
        else:
            self._browser = await chromium.launch(
                headless=self.config.headless,
                executable_path=exec_path,
                channel=self.config.channel,
                slow_mo=self.config.slow_mo_ms,
                args=launch_args,
            )
            self._context = await self._browser.new_context(viewport=viewport)

        self._context.set_default_timeout(self.config.default_timeout_ms)

        # Register new page listener so popup tabs become known
        self._context.on("page", self._on_new_page)

        pages = self._context.pages
        if pages:
            self._active_page = pages[0]
        else:
            self._active_page = await self._context.new_page()

        return self._active_page

    def _on_new_page(self, page: Page) -> None:
        """Automatically track newly opened tabs/popups as the active page."""
        self._active_page = page

    async def get_current_page(self) -> Page:
        """Return the active Playwright Page, launching the browser if needed."""
        if self._context is None:
            return await self.launch()
        if self._active_page is None or self._active_page.is_closed():
            pages = [p for p in self._context.pages if not p.is_closed()]
            if pages:
                self._active_page = pages[-1]
            else:
                self._active_page = await self._context.new_page()
        return self._active_page

    async def navigate(
        self,
        url: str,
        wait_until: Literal[
            "commit", "domcontentloaded", "load", "networkidle"
        ] = "domcontentloaded",
    ) -> Page:
        """Navigate the current tab to a URL after checking domain safety policies."""
        target_url = url.strip()
        if "://" not in target_url and not target_url.startswith(("about:", "data:", "file:")):
            target_url = f"https://{target_url}"

        self.ensure_url_allowed(target_url)
        page = await self.get_current_page()
        await page.goto(target_url, wait_until=wait_until, timeout=self.config.default_timeout_ms)
        # Re-verify final URL after any redirects
        self.ensure_url_allowed(page.url)
        await self._wait_for_page_settle(page)
        return page

    async def go_back(self) -> Page:
        """Navigate back in the current tab's history."""
        page = await self.get_current_page()
        await page.go_back(wait_until="domcontentloaded", timeout=self.config.default_timeout_ms)
        self.ensure_url_allowed(page.url)
        await self._wait_for_page_settle(page)
        return page

    async def get_tabs(self) -> list[TabInfo]:
        """Return a list of all open tabs with their IDs, URLs, titles, and active status."""
        if self._context is None:
            return []
        active = await self.get_current_page()
        tabs: list[TabInfo] = []
        for idx, page in enumerate(self._context.pages):
            if page.is_closed():
                continue
            try:
                title = await page.title()
            except Exception:
                title = ""
            tabs.append(
                TabInfo(
                    tab_id=idx,
                    url=page.url,
                    title=title,
                    is_active=(page == active),
                )
            )
        return tabs

    async def open_tab(self, url: str | None = None) -> int:
        """Open a new browser tab, make it active, optionally navigate to a URL, and return its tab_id."""
        if self._context is None:
            await self.launch()
        assert self._context is not None
        if url:
            target_url = url.strip()
            if "://" not in target_url and not target_url.startswith(("about:", "data:", "file:")):
                target_url = f"https://{target_url}"
            self.ensure_url_allowed(target_url)
        new_page = await self._context.new_page()
        self._active_page = new_page
        if url:
            await self.navigate(url)
        return self._context.pages.index(new_page)

    async def switch_tab(self, tab_id: int) -> Page:
        """Switch the active tab to the given integer tab_id."""
        if self._context is None:
            await self.launch()
        assert self._context is not None
        pages = self._context.pages
        if tab_id < 0 or tab_id >= len(pages):
            raise IndexError(f"Invalid tab_id {tab_id}. Open tab count: {len(pages)}.")
        target = pages[tab_id]
        if target.is_closed():
            raise RuntimeError(f"Tab {tab_id} is already closed.")
        self._active_page = target
        await target.bring_to_front()
        return target

    async def close_tab(self, tab_id: int | None = None) -> None:
        """Close the specified tab (or the currently active tab if None)."""
        if self._context is None:
            return
        pages = self._context.pages
        if not pages:
            return
        if tab_id is None:
            target = await self.get_current_page()
        else:
            if tab_id < 0 or tab_id >= len(pages):
                raise IndexError(f"Invalid tab_id {tab_id}. Open tab count: {len(pages)}.")
            target = pages[tab_id]

        if not target.is_closed():
            await target.close()

        remaining = [p for p in self._context.pages if not p.is_closed()]
        if remaining:
            self._active_page = remaining[-1]
            await self._active_page.bring_to_front()
        else:
            self._active_page = await self._context.new_page()

    def _resolve_locator(self, page: Page, selector_or_locator: str | int | Locator) -> Locator:
        """Resolve an integer webpilot element index, CSS/XPath string, or Playwright Locator."""
        if isinstance(selector_or_locator, Locator):
            return selector_or_locator
        if isinstance(selector_or_locator, int):
            return page.locator(f'[data-webpilot-id="{selector_or_locator}"]').first
        return page.locator(selector_or_locator).first

    async def click(
        self,
        selector_or_locator: str | int | Locator,
        timeout_ms: int | None = None,
    ) -> None:
        """Click an element by selector, webpilot index, or Locator with fallback to JS click."""
        page = await self.get_current_page()
        locator = self._resolve_locator(page, selector_or_locator)
        timeout = timeout_ms or self.config.default_timeout_ms
        try:
            await locator.scroll_into_view_if_needed(timeout=min(timeout, 5000))
        except Exception:
            pass

        try:
            await locator.click(timeout=timeout)
        except Exception:
            # Fallback to direct DOM click if obscured by sticky overlay
            await locator.evaluate("el => el.click()")

        await self._wait_for_page_settle(page)
        self.ensure_url_allowed(page.url)

    async def type_text(
        self,
        selector_or_locator: str | int | Locator,
        text: str,
        clear: bool = True,
        press_enter: bool = False,
    ) -> None:
        """Input text into an element or select an option if it is a <select> tag."""
        page = await self.get_current_page()
        locator = self._resolve_locator(page, selector_or_locator)
        try:
            await locator.scroll_into_view_if_needed(timeout=3000)
        except Exception:
            pass

        tag_name = ""
        try:
            tag_name = (await locator.evaluate("el => el.tagName.toLowerCase()")) or ""
        except Exception:
            pass

        if tag_name == "select":
            try:
                await locator.select_option(label=text, timeout=3000)
            except Exception:
                await locator.select_option(value=text, timeout=3000)
        else:
            if clear:
                try:
                    await locator.fill(text, timeout=self.config.default_timeout_ms)
                except Exception:
                    await locator.click(timeout=3000)
                    await page.keyboard.type(text)
            else:
                await locator.click(timeout=3000)
                await page.keyboard.type(text)

        if press_enter:
            await page.keyboard.press("Enter")
            await self._wait_for_page_settle(page)
            self.ensure_url_allowed(page.url)

    async def send_keys(self, keys: str) -> None:
        """Send a keyboard key or shortcut (e.g. 'Enter', 'Escape', 'Control+a') to the active page."""
        page = await self.get_current_page()
        await page.keyboard.press(keys)
        await self._wait_for_page_settle(page)
        self.ensure_url_allowed(page.url)

    async def scroll(
        self,
        direction: Literal["up", "down", "left", "right"] = "down",
        amount: int = 600,
    ) -> ScrollInfo:
        """Scroll the viewport in the requested direction and return updated scroll telemetry."""
        page = await self.get_current_page()
        dx, dy = 0, 0
        if direction == "down":
            dy = abs(amount)
        elif direction == "up":
            dy = -abs(amount)
        elif direction == "right":
            dx = abs(amount)
        elif direction == "left":
            dx = -abs(amount)

        await page.evaluate(f"window.scrollBy({dx}, {dy})")
        await asyncio.sleep(0.15)
        return await self.get_scroll_info()

    async def get_scroll_info(self) -> ScrollInfo:
        """Query the current page scroll position and viewport metrics."""
        page = await self.get_current_page()
        try:
            metrics = await page.evaluate(
                """() => {
                    const scrollX = Math.round(window.scrollX || window.pageXOffset || 0);
                    const scrollY = Math.round(window.scrollY || window.pageYOffset || 0);
                    const vh = Math.round(window.innerHeight || document.documentElement.clientHeight || 800);
                    const totalH = Math.round(
                        Math.max(
                            document.body ? document.body.scrollHeight : 0,
                            document.documentElement ? document.documentElement.scrollHeight : 0,
                            vh
                        )
                    );
                    const below = Math.max(0, totalH - (scrollY + vh));
                    return {
                        scroll_x: scrollX,
                        scroll_y: scrollY,
                        viewport_height: vh,
                        total_height: totalH,
                        pixels_above: scrollY,
                        pixels_below: below
                    };
                }"""
            )
            return ScrollInfo(**metrics)
        except Exception:
            return ScrollInfo()

    async def screenshot(self, full_page: bool = False) -> str:
        """Take a PNG screenshot of the active page and return it as a base64-encoded string."""
        page = await self.get_current_page()
        raw_bytes = await page.screenshot(full_page=full_page, type="png")
        return base64.b64encode(raw_bytes).decode("ascii")

    async def _wait_for_page_settle(self, page: Page, delay_seconds: float = 0.2) -> None:
        """Wait briefly for DOM mutations after navigation or interaction."""
        try:
            await page.wait_for_load_state("domcontentloaded", timeout=3000)
        except Exception:
            pass
        if delay_seconds > 0:
            await asyncio.sleep(delay_seconds)

    async def close(self) -> None:
        """Close the browser context, browser instance, and Playwright runtime."""
        if self._context is not None:
            try:
                await self._context.close()
            except Exception as exc:
                logger.debug("Ignoring error closing BrowserContext: %s", exc)
            self._context = None

        if self._browser is not None:
            try:
                await self._browser.close()
            except Exception as exc:
                logger.debug("Ignoring error closing Browser: %s", exc)
            self._browser = None

        if self._playwright is not None:
            try:
                await self._playwright.stop()
            except Exception as exc:
                logger.debug("Ignoring error stopping Playwright: %s", exc)
            self._playwright = None

        self._active_page = None
