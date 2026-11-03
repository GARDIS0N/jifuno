"""Model Context Protocol (MCP) server exposing WebPilot as an MCP tool for AI apps."""

from __future__ import annotations

import asyncio
import json
import sys
from typing import Any

from webpilot.agent.service import Agent
from webpilot.browser.session import BrowserSession
from webpilot.browser.views import BrowserConfig
from webpilot.llm.adapters import create_chat_model

MCP_TOOL_SCHEMA: dict[str, Any] = {
    "name": "webpilot_run_task",
    "description": (
        "Run an autonomous WebPilot browser agent task in a real Chromium browser "
        "and return the final result, visited URLs, and extracted content."
    ),
    "inputSchema": {
        "type": "object",
        "properties": {
            "task": {
                "type": "string",
                "description": "Plain-English task for WebPilot to execute in the browser.",
            },
            "model": {
                "type": "string",
                "description": "Optional LLM model override (e.g. 'gpt-4o', 'gemini/gemini-2.5-flash').",
            },
            "headless": {
                "type": "boolean",
                "default": True,
                "description": "Whether to run Chromium in headless mode.",
            },
            "max_steps": {
                "type": "integer",
                "default": 15,
                "description": "Maximum number of observe-think-act steps.",
            },
            "allowed_domains": {
                "type": "array",
                "items": {"type": "string"},
                "description": "Optional list of allowed domain patterns.",
            },
            "blocked_domains": {
                "type": "array",
                "items": {"type": "string"},
                "description": "Optional list of blocked domain patterns.",
            },
        },
        "required": ["task"],
    },
}


async def run_browser_task(
    task: str,
    model: str | None = None,
    headless: bool = True,
    max_steps: int = 15,
    allowed_domains: list[str] | None = None,
    blocked_domains: list[str] | None = None,
    llm: Any | None = None,
    browser: BrowserSession | None = None,
) -> dict[str, Any]:
    """Execute a WebPilot browser task and return a structured dictionary for MCP clients."""
    resolved_llm = llm or create_chat_model(model=model)

    if browser is not None:
        agent: Agent[Any] = Agent(
            task=task,
            llm=resolved_llm,
            browser=browser,
            max_steps=max_steps,
            allowed_domains=allowed_domains,
            blocked_domains=blocked_domains,
        )
        history = await agent.run()
    else:
        config = BrowserConfig(
            headless=headless,
            allowed_domains=list(allowed_domains or []),
            blocked_domains=list(blocked_domains or []),
        )
        async with BrowserSession(config) as session:
            agent = Agent(
                task=task,
                llm=resolved_llm,
                browser=session,
                max_steps=max_steps,
            )
            history = await agent.run()

    return {
        "task": history.task,
        "success": history.is_successful(),
        "final_result": history.final_result(),
        "steps_taken": len(history.steps),
        "extracted_content": history.extracted_content,
        "errors": history.errors,
        "urls": history.urls(),
    }


async def handle_mcp_jsonrpc_request(
    request: dict[str, Any],
    task_runner: Any = run_browser_task,
) -> dict[str, Any] | None:
    """Process a single JSON-RPC 2.0 MCP message (initialize, tools/list, tools/call)."""
    method = request.get("method", "")
    req_id = request.get("id")
    params = request.get("params") or {}

    if method == "notifications/initialized":
        return None

    if method == "initialize":
        return {
            "jsonrpc": "2.0",
            "id": req_id,
            "result": {
                "protocolVersion": "2024-11-05",
                "capabilities": {"tools": {}},
                "serverInfo": {"name": "webpilot-mcp", "version": "0.1.0"},
            },
        }

    if method == "tools/list":
        return {
            "jsonrpc": "2.0",
            "id": req_id,
            "result": {"tools": [MCP_TOOL_SCHEMA]},
        }

    if method == "tools/call":
        tool_name = params.get("name")
        arguments = params.get("arguments") or {}
        if tool_name != "webpilot_run_task":
            return {
                "jsonrpc": "2.0",
                "id": req_id,
                "error": {"code": -32601, "message": f"Unknown tool: {tool_name}"},
            }
        try:
            outcome = await task_runner(
                task=arguments["task"],
                model=arguments.get("model"),
                headless=arguments.get("headless", True),
                max_steps=int(arguments.get("max_steps", 15)),
                allowed_domains=arguments.get("allowed_domains"),
                blocked_domains=arguments.get("blocked_domains"),
            )
            return {
                "jsonrpc": "2.0",
                "id": req_id,
                "result": {
                    "content": [
                        {
                            "type": "text",
                            "text": json.dumps(outcome, indent=2, ensure_ascii=False),
                        }
                    ],
                    "isError": not outcome.get("success", False),
                },
            }
        except Exception as exc:
            return {
                "jsonrpc": "2.0",
                "id": req_id,
                "result": {
                    "content": [{"type": "text", "text": f"Error: {exc}"}],
                    "isError": True,
                },
            }

    return {
        "jsonrpc": "2.0",
        "id": req_id,
        "error": {"code": -32601, "message": f"Method not found: {method}"},
    }


def create_fastmcp_server() -> Any:
    """Create an official FastMCP server instance if the `mcp` package is installed."""
    from mcp.server.fastmcp import FastMCP

    mcp = FastMCP("webpilot")

    @mcp.tool(
        name="webpilot_run_task",
        description=MCP_TOOL_SCHEMA["description"],
    )
    async def webpilot_run_task(
        task: str,
        model: str | None = None,
        headless: bool = True,
        max_steps: int = 15,
        allowed_domains: list[str] | None = None,
        blocked_domains: list[str] | None = None,
    ) -> str:
        result = await run_browser_task(
            task=task,
            model=model,
            headless=headless,
            max_steps=max_steps,
            allowed_domains=allowed_domains,
            blocked_domains=blocked_domains,
        )
        return json.dumps(result, indent=2, ensure_ascii=False)

    return mcp


async def _stdio_jsonrpc_loop() -> None:
    """Fallback JSON-RPC 2.0 stdio loop for MCP clients."""
    loop = asyncio.get_running_loop()
    while True:
        line = await loop.run_in_executor(None, sys.stdin.readline)
        if not line:
            break
        line = line.strip()
        if not line:
            continue
        try:
            req = json.loads(line)
            resp = await handle_mcp_jsonrpc_request(req)
            if resp is not None:
                sys.stdout.write(json.dumps(resp) + "\n")
                sys.stdout.flush()
        except Exception as exc:
            err_resp = {
                "jsonrpc": "2.0",
                "id": None,
                "error": {"code": -32700, "message": f"Parse error: {exc}"},
            }
            sys.stdout.write(json.dumps(err_resp) + "\n")
            sys.stdout.flush()


def run_mcp_server() -> None:
    """Start the WebPilot MCP server over stdio."""
    try:
        server = create_fastmcp_server()
        server.run(transport="stdio")
    except ImportError:
        asyncio.run(_stdio_jsonrpc_loop())


if __name__ == "__main__":
    run_mcp_server()
