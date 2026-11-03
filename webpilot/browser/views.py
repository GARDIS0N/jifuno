"""Data models and configuration for the WebPilot browser module."""

from __future__ import annotations

from pydantic import BaseModel, Field


class DomainSecurityError(PermissionError):
    """Raised when navigation targets a domain blocked by safety rules."""


class BrowserConfig(BaseModel):
    """Configuration options for launching and managing a Playwright BrowserSession."""

    headless: bool = True
    user_data_dir: str | None = None
    chrome_executable_path: str | None = None
    channel: str | None = None
    viewport_width: int = 1280
    viewport_height: int = 800
    allowed_domains: list[str] = Field(default_factory=list)
    blocked_domains: list[str] = Field(default_factory=list)
    default_timeout_ms: int = 15000
    slow_mo_ms: int = 0
    extra_chromium_args: list[str] = Field(default_factory=list)


class TabInfo(BaseModel):
    """Metadata describing an open browser tab."""

    tab_id: int
    url: str
    title: str
    is_active: bool = False


class ScrollInfo(BaseModel):
    """Scroll position and viewport geometry information."""

    scroll_x: int = 0
    scroll_y: int = 0
    viewport_height: int = 800
    total_height: int = 800
    pixels_above: int = 0
    pixels_below: int = 0
