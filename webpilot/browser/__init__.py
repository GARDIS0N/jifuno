"""Browser management module for WebPilot."""

from webpilot.browser.session import BrowserSession
from webpilot.browser.views import BrowserConfig, DomainSecurityError, ScrollInfo, TabInfo

__all__ = [
    "BrowserConfig",
    "BrowserSession",
    "DomainSecurityError",
    "ScrollInfo",
    "TabInfo",
]
