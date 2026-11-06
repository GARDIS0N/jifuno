"""Tool registry, built-in browser actions, sensitive data substitution, and safety checks."""

from __future__ import annotations

import asyncio
import inspect
import re
from collections.abc import Awaitable, Callable
from dataclasses import dataclass
from typing import Any, get_type_hints

from pydantic import BaseModel, create_model

from webpilot.browser.session import BrowserSession
from webpilot.dom.views import DOMElementNode, DOMState
from webpilot.llm.base import ChatModel
from webpilot.llm.views import ChatMessage
from webpilot.tools.views import (
    ActionResult,
    ClickElementParams,
    CloseTabParams,
    DoneParams,
    ExtractContentParams,
    GoBackParams,
    GoToUrlParams,
    InputTextParams,
    OpenTabParams,
    ScrollParams,
    SendKeysParams,
    SwitchTabParams,
    WaitParams,
)

ConfirmationCallback = Callable[[str, dict[str, Any], str], bool | Awaitable[bool]]

_SECRET_TAG_RE = re.compile(r"<secret>([a-zA-Z0-9_.\-]+)</secret>")
_DOUBLE_BRACE_RE = re.compile(r"\{\{\s*([a-zA-Z0-9_.\-]+)\s*\}\}")
_DOLLAR_SECRET_RE = re.compile(r"\$SECRET:([a-zA-Z0-9_.\-]+)")

IRREVERSIBLE_KEYWORDS: tuple[str, ...] = (
    "buy now",
    "place order",
    "complete purchase",
    "submit payment",
    "pay now",
    "authorize payment",
    "confirm purchase",
    "send money",
    "wire transfer",
    "transfer funds",
    "confirm transfer",
    "delete account",
    "permanently delete",
    "remove account",
    "delete repository",
    "erase all",
    "drop database",
)

INJECTED_PARAM_NAMES = {"browser", "session", "dom_state", "llm", "page"}


def flatten_sensitive_data(
    sensitive_data: dict[str, Any] | None,
    current_url: str | None = None,
) -> dict[str, str]:
    """Flatten flat or domain-scoped sensitive_data into key -> secret mappings."""
    if not sensitive_data:
        return {}

    flat: dict[str, str] = {}
    for key, val in sensitive_data.items():
        if isinstance(val, dict):
            # Domain-scoped mapping: {"https://example.com": {"user": "...", "pass": "..."}}
            if current_url is None or key == "*" or key.lower() in current_url.lower():
                for sub_k, sub_v in val.items():
                    if sub_v is not None:
                        flat[str(sub_k)] = str(sub_v)
        elif val is not None:
            flat[str(key)] = str(val)
    return flat


def substitute_sensitive_data(
    value: Any,
    sensitive_data: dict[str, Any] | None,
    current_url: str | None = None,
) -> Any:
    """Replace <secret>key</secret> or {{key}} placeholders with real values at execution time."""
    secrets = flatten_sensitive_data(sensitive_data, current_url=current_url)
    if not secrets:
        return value

    if isinstance(value, str):
        result = _SECRET_TAG_RE.sub(lambda m: secrets.get(m.group(1), m.group(0)), value)
        result = _DOUBLE_BRACE_RE.sub(lambda m: secrets.get(m.group(1), m.group(0)), result)
        result = _DOLLAR_SECRET_RE.sub(lambda m: secrets.get(m.group(1), m.group(0)), result)
        return result

    if isinstance(value, dict):
        return {
            k: substitute_sensitive_data(v, sensitive_data, current_url=current_url)
            for k, v in value.items()
        }

    if isinstance(value, list):
        return [
            substitute_sensitive_data(v, sensitive_data, current_url=current_url) for v in value
        ]

    return value


def mask_sensitive_data(
    value: Any,
    sensitive_data: dict[str, Any] | None,
) -> Any:
    """Scrub any plaintext sensitive values from strings, dicts, or lists before logging/saving."""
    all_secrets = flatten_sensitive_data(sensitive_data, current_url=None)
    if not all_secrets:
        return value

    if isinstance(value, str):
        masked = value
        for key, secret_val in all_secrets.items():
            if secret_val and len(secret_val) >= 2 and secret_val in masked:
                masked = masked.replace(secret_val, f"<secret>{key}</secret>")
        return masked

    if isinstance(value, dict):
        return {k: mask_sensitive_data(v, sensitive_data) for k, v in value.items()}

    if isinstance(value, list):
        return [mask_sensitive_data(v, sensitive_data) for v in value]

    return value


def detect_irreversible_action(
    action_name: str,
    params: dict[str, Any],
    dom_state: DOMState | None = None,
) -> str | None:
    """Inspect an action and target DOM element to determine if it is potentially irreversible."""
    if action_name in ("click_element", "input_text") and dom_state is not None:
        idx = params.get("index")
        if isinstance(idx, int):
            node: DOMElementNode | None = dom_state.get_element(idx)
            if node is not None:
                haystack_parts = [
                    node.text,
                    node.attributes.get("value", ""),
                    node.attributes.get("aria-label", ""),
                    node.attributes.get("title", ""),
                    node.attributes.get("id", ""),
                    node.attributes.get("name", ""),
                    node.attributes.get("action", ""),
                ]
                haystack = " ".join(haystack_parts).lower()
                for keyword in IRREVERSIBLE_KEYWORDS:
                    if keyword in haystack:
                        return (
                            f"Action '{action_name}' on element [{idx}] (<{node.tag}> "
                            f"'{node.text or node.attributes.get('value', '')}') matches "
                            f"irreversible operation pattern '{keyword}'."
                        )
    return None


@dataclass
class RegisteredAction:
    """Internal record for a registered tool action."""

    name: str
    description: str
    func: Callable[..., Any]
    param_model: type[BaseModel]
    requires_confirmation: bool = False


class ToolRegistry:
    """Registry of browser and custom actions with @tools.action(description=...) decorator."""

    def __init__(self, register_defaults: bool = True) -> None:
        self._actions: dict[str, RegisteredAction] = {}
        if register_defaults:
            self._register_builtin_actions()

    @property
    def actions(self) -> dict[str, RegisteredAction]:
        """Return a mapping of registered action names to RegisteredAction objects."""
        return dict(self._actions)

    def action(
        self,
        description: str,
        name: str | None = None,
        param_model: type[BaseModel] | None = None,
        requires_confirmation: bool = False,
    ) -> Callable[[Callable[..., Any]], Callable[..., Any]]:
        """Decorator to register a custom sync or async function as an agent tool."""

        def decorator(func: Callable[..., Any]) -> Callable[..., Any]:
            action_name = name or func.__name__
            resolved_model = param_model or self._build_param_model(action_name, func)
            self._actions[action_name] = RegisteredAction(
                name=action_name,
                description=description,
                func=func,
                param_model=resolved_model,
                requires_confirmation=requires_confirmation,
            )
            return func

        return decorator

    def _build_param_model(
        self,
        action_name: str,
        func: Callable[..., Any],
    ) -> type[BaseModel]:
        """Infer a Pydantic parameter model from function signature annotations."""
        sig = inspect.signature(func)
        try:
            type_hints = get_type_hints(func)
        except Exception:
            type_hints = {}

        fields: dict[str, Any] = {}
        for param_name, param in sig.parameters.items():
            if param_name in INJECTED_PARAM_NAMES:
                continue
            if param.kind in (inspect.Parameter.VAR_POSITIONAL, inspect.Parameter.VAR_KEYWORD):
                continue

            annotation = type_hints.get(param_name, param.annotation)
            if annotation is inspect.Parameter.empty:
                annotation = Any

            if isinstance(annotation, type) and issubclass(annotation, BaseModel):
                return annotation

            default = ... if param.default is inspect.Parameter.empty else param.default
            fields[param_name] = (annotation, default)

        model_name = "".join(part.capitalize() for part in action_name.split("_")) + "Params"
        return create_model(model_name, **fields)

    def get_action(self, name: str) -> RegisteredAction | None:
        """Retrieve a RegisteredAction by name."""
        return self._actions.get(name)

    def get_prompt_description(self) -> str:
        """Format all registered actions and their JSON schemas for the LLM system prompt."""
        lines: list[str] = ["Available Actions:"]
        for name, act in self._actions.items():
            schema = act.param_model.model_json_schema()
            props = schema.get("properties", {})
            required = set(schema.get("required", []))
            param_strs: list[str] = []
            for p_name, p_info in props.items():
                p_type = p_info.get("type") or p_info.get("anyOf", [{}])[0].get("type", "any")
                req_marker = "*" if p_name in required else ""
                default_val = f"={p_info['default']!r}" if "default" in p_info else ""
                param_strs.append(f"{p_name}{req_marker}: {p_type}{default_val}")
            sig_str = ", ".join(param_strs)
            confirm_tag = " [REQUIRES CONFIRMATION]" if act.requires_confirmation else ""
            lines.append(f"- {name}({sig_str}): {act.description}{confirm_tag}")
        return "\n".join(lines)

    async def execute(
        self,
        action_name: str,
        params: dict[str, Any] | BaseModel | None,
        browser: BrowserSession,
        dom_state: DOMState | None = None,
        llm: ChatModel | None = None,
        sensitive_data: dict[str, Any] | None = None,
        require_confirmation: bool = True,
        confirmation_callback: ConfirmationCallback | None = None,
    ) -> ActionResult:
        """Validate parameters, substitute secrets, check safety confirmation, and execute an action."""
        registered = self._actions.get(action_name)
        if registered is None:
            return ActionResult(
                action_name=action_name,
                params={},
                success=False,
                error=f"Unknown action '{action_name}'. Available: {list(self._actions.keys())}",
            )

        raw_params: dict[str, Any]
        if params is None:
            raw_params = {}
        elif isinstance(params, BaseModel):
            raw_params = params.model_dump()
        elif isinstance(params, dict):
            raw_params = dict(params)
        else:
            raw_params = {}

        safe_logged_params = mask_sensitive_data(raw_params, sensitive_data)

        # Safety confirmation check for irreversible operations
        risk_reason: str | None = None
        if registered.requires_confirmation:
            risk_reason = f"Action '{action_name}' is marked as requiring explicit confirmation."
        else:
            risk_reason = detect_irreversible_action(action_name, raw_params, dom_state)

        if risk_reason and require_confirmation:
            approved = await self._request_confirmation(
                action_name=action_name,
                safe_params=safe_logged_params,
                reason=risk_reason,
                callback=confirmation_callback,
            )
            if not approved:
                return ActionResult(
                    action_name=action_name,
                    params=safe_logged_params,
                    success=False,
                    error=f"Action cancelled by safety confirmation guard: {risk_reason}",
                )

        # Substitute sensitive_data placeholders right at execution time
        current_url: str | None = dom_state.url if dom_state else None
        if current_url is None and browser.is_running:
            try:
                page = await browser.get_current_page()
                current_url = page.url
            except Exception:
                current_url = None

        exec_params_dict = substitute_sensitive_data(
            raw_params,
            sensitive_data=sensitive_data,
            current_url=current_url,
        )

        try:
            validated_model = registered.param_model.model_validate(exec_params_dict)
        except Exception as exc:
            return ActionResult(
                action_name=action_name,
                params=safe_logged_params,
                success=False,
                error=mask_sensitive_data(
                    f"Invalid parameters for '{action_name}': {exc}", sensitive_data
                ),
            )

        try:
            result = await self._invoke_handler(
                registered=registered,
                validated_model=validated_model,
                browser=browser,
                dom_state=dom_state,
                llm=llm,
            )
            result.action_name = action_name
            result.params = safe_logged_params
            if result.extracted_content:
                result.extracted_content = mask_sensitive_data(
                    result.extracted_content, sensitive_data
                )
            if result.error:
                result.error = mask_sensitive_data(result.error, sensitive_data)
            return result
        except Exception as exc:
            return ActionResult(
                action_name=action_name,
                params=safe_logged_params,
                success=False,
                error=mask_sensitive_data(str(exc), sensitive_data),
            )

    async def _request_confirmation(
        self,
        action_name: str,
        safe_params: dict[str, Any],
        reason: str,
        callback: ConfirmationCallback | None,
    ) -> bool:
        """Ask the user or configured callback for confirmation before an irreversible action."""
        if callback is not None:
            outcome = callback(action_name, safe_params, reason)
            if inspect.isawaitable(outcome):
                return bool(await outcome)
            return bool(outcome)

        # Non-interactive safe default: deny unless callback approves
        return False

    async def _invoke_handler(
        self,
        registered: RegisteredAction,
        validated_model: BaseModel,
        browser: BrowserSession,
        dom_state: DOMState | None,
        llm: ChatModel | None,
    ) -> ActionResult:
        """Call the underlying sync or async tool function with injected context."""
        sig = inspect.signature(registered.func)
        call_kwargs: dict[str, Any] = {}
        model_dump = validated_model.model_dump()

        for p_name, param in sig.parameters.items():
            if p_name in ("browser", "session"):
                call_kwargs[p_name] = browser
            elif p_name == "dom_state":
                call_kwargs[p_name] = dom_state
            elif p_name == "llm":
                call_kwargs[p_name] = llm
            elif p_name == "page":
                call_kwargs[p_name] = await browser.get_current_page()
            elif p_name == "params" or (
                isinstance(param.annotation, type) and issubclass(param.annotation, BaseModel)
            ):
                call_kwargs[p_name] = validated_model
            elif p_name in model_dump:
                call_kwargs[p_name] = model_dump[p_name]

        raw_out = registered.func(**call_kwargs)
        if inspect.isawaitable(raw_out):
            raw_out = await raw_out

        if isinstance(raw_out, ActionResult):
            return raw_out
        if isinstance(raw_out, str):
            return ActionResult(success=True, extracted_content=raw_out)
        if raw_out is None:
            return ActionResult(success=True)
        return ActionResult(success=True, extracted_content=str(raw_out))

    def _register_builtin_actions(self) -> None:
        """Register the 12 core browser actions required by WebPilot."""

        @self.action(
            name="go_to_url",
            description="Navigate the active browser tab to the specified URL.",
            param_model=GoToUrlParams,
        )
        async def go_to_url(params: GoToUrlParams, browser: BrowserSession) -> ActionResult:
            page = await browser.navigate(params.url)
            return ActionResult(
                success=True,
                extracted_content=f"Navigated to {page.url}",
            )

        @self.action(
            name="click_element",
            description="Click the interactive element with numeric [index] on the page.",
            param_model=ClickElementParams,
        )
        async def click_element(
            params: ClickElementParams,
            browser: BrowserSession,
            dom_state: DOMState | None = None,
        ) -> ActionResult:
            selector: int | str = params.index
            label = f"[{params.index}]"
            if dom_state is not None:
                node = dom_state.get_element(params.index)
                if node is not None:
                    label = f"[{params.index}] <{node.tag}> '{node.text[:50]}'"
            await browser.click(selector)
            return ActionResult(
                success=True,
                extracted_content=f"Clicked element {label}",
            )

        @self.action(
            name="input_text",
            description="Type text into an input/textarea or choose an option in a <select> by [index].",
            param_model=InputTextParams,
        )
        async def input_text(
            params: InputTextParams,
            browser: BrowserSession,
        ) -> ActionResult:
            await browser.type_text(
                params.index,
                params.text,
                clear=params.clear,
                press_enter=params.press_enter,
            )
            return ActionResult(
                success=True,
                extracted_content=f"Entered text into element [{params.index}]",
            )

        @self.action(
            name="scroll",
            description="Scroll the page viewport up, down, left, or right by pixel amount.",
            param_model=ScrollParams,
        )
        async def scroll(params: ScrollParams, browser: BrowserSession) -> ActionResult:
            info = await browser.scroll(direction=params.direction, amount=params.amount)
            return ActionResult(
                success=True,
                extracted_content=(
                    f"Scrolled {params.direction} by {params.amount}px "
                    f"(scroll_y={info.scroll_y}, pixels_below={info.pixels_below})"
                ),
            )

        @self.action(
            name="send_keys",
            description="Press a keyboard key or shortcut (e.g. 'Enter', 'Escape', 'Tab', 'ArrowDown').",
            param_model=SendKeysParams,
        )
        async def send_keys(params: SendKeysParams, browser: BrowserSession) -> ActionResult:
            await browser.send_keys(params.keys)
            return ActionResult(
                success=True,
                extracted_content=f"Sent keys '{params.keys}'",
            )

        @self.action(
            name="switch_tab",
            description="Switch active focus to another open browser tab by integer tab_id.",
            param_model=SwitchTabParams,
        )
        async def switch_tab(params: SwitchTabParams, browser: BrowserSession) -> ActionResult:
            page = await browser.switch_tab(params.tab_id)
            return ActionResult(
                success=True,
                extracted_content=f"Switched to tab {params.tab_id} ({page.url})",
            )

        @self.action(
            name="open_tab",
            description="Open a new browser tab and optionally navigate it to a URL.",
            param_model=OpenTabParams,
        )
        async def open_tab(params: OpenTabParams, browser: BrowserSession) -> ActionResult:
            tab_id = await browser.open_tab(params.url)
            return ActionResult(
                success=True,
                extracted_content=f"Opened new tab {tab_id}"
                + (f" at {params.url}" if params.url else ""),
            )

        @self.action(
            name="close_tab",
            description="Close the specified browser tab (or the current tab if tab_id is omitted).",
            param_model=CloseTabParams,
        )
        async def close_tab(params: CloseTabParams, browser: BrowserSession) -> ActionResult:
            await browser.close_tab(params.tab_id)
            return ActionResult(
                success=True,
                extracted_content=f"Closed tab {params.tab_id if params.tab_id is not None else 'active'}",
            )

        @self.action(
            name="extract_content",
            description="Extract relevant text or structured information from the current page.",
            param_model=ExtractContentParams,
        )
        async def extract_content(
            params: ExtractContentParams,
            browser: BrowserSession,
            dom_state: DOMState | None = None,
            llm: ChatModel | None = None,
        ) -> ActionResult:
            page_text = ""
            if dom_state is not None and dom_state.page_text:
                page_text = dom_state.page_text
            else:
                page = await browser.get_current_page()
                try:
                    page_text = await page.evaluate(
                        "() => document.body ? document.body.innerText : ''"
                    )
                except Exception:
                    page_text = ""

            if llm is not None and page_text.strip():
                try:
                    resp = await llm.ainvoke(
                        [
                            ChatMessage(
                                role="system",
                                content="Extract only the requested facts concisely and accurately from the page text.",
                            ),
                            ChatMessage(
                                role="user",
                                content=f"Goal: {params.goal}\n\nPage Text:\n{page_text[:8000]}",
                            ),
                        ]
                    )
                    if resp.content.strip():
                        return ActionResult(
                            success=True,
                            extracted_content=resp.content.strip(),
                            include_in_memory=True,
                        )
                except Exception:
                    pass

            snippet = page_text.strip()[:4000] if page_text else "(no visible page text)"
            return ActionResult(
                success=True,
                extracted_content=snippet,
                include_in_memory=True,
            )

        @self.action(
            name="go_back",
            description="Navigate back to the previous page in the current tab's history.",
            param_model=GoBackParams,
        )
        async def go_back(params: GoBackParams, browser: BrowserSession) -> ActionResult:
            page = await browser.go_back()
            return ActionResult(
                success=True,
                extracted_content=f"Navigated back to {page.url}",
            )

        @self.action(
            name="wait",
            description="Pause execution for a given number of seconds to allow page updates.",
            param_model=WaitParams,
        )
        async def wait(params: WaitParams) -> ActionResult:
            await asyncio.sleep(min(max(params.seconds, 0.0), 30.0))
            return ActionResult(
                success=True,
                extracted_content=f"Waited for {params.seconds} seconds",
            )

        @self.action(
            name="done",
            description="Complete the task and return the final result text or structured data.",
            param_model=DoneParams,
        )
        async def done(params: DoneParams) -> ActionResult:
            import json as _json

            final_text = params.text
            if params.data and not final_text:
                final_text = _json.dumps(params.data)
            return ActionResult(
                success=params.success,
                is_done=True,
                extracted_content=final_text,
                include_in_memory=True,
            )


Tools = ToolRegistry
