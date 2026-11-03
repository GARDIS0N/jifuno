"""Command-line interface for WebPilot with Rich live step logging."""

from __future__ import annotations

import argparse
import asyncio
import json
import sys
from collections.abc import Sequence
from typing import Any

from rich.console import Console
from rich.panel import Panel
from rich.table import Table
from rich.text import Text

from webpilot.agent.service import Agent
from webpilot.agent.views import AgentStepRecord
from webpilot.browser.session import BrowserSession
from webpilot.browser.views import BrowserConfig
from webpilot.llm.adapters import create_chat_model


def _str_to_bool(val: str | bool) -> bool:
    if isinstance(val, bool):
        return val
    v = val.strip().lower()
    if v in ("1", "true", "yes", "y", "on"):
        return True
    if v in ("0", "false", "no", "n", "off"):
        return False
    raise argparse.ArgumentTypeError(f"Expected boolean value, got {val!r}")


class RichStepLogger:
    """Renders each AgentStepRecord (thought, actions, results) as a styled Rich panel."""

    def __init__(self, console: Console, max_steps: int = 25) -> None:
        self.console = console
        self.max_steps = max_steps

    def log_step(self, step: AgentStepRecord) -> None:
        """Render a single step's thought, actions, and results."""
        grid = Table.grid(padding=(0, 1))
        grid.add_column(style="bold cyan", justify="right", width=10)
        grid.add_column(overflow="fold")

        if step.url:
            grid.add_row("URL:", Text(step.url, style="underline blue"))
        if step.thought:
            grid.add_row("Thought:", Text(step.thought, style="italic yellow"))
        if step.next_goal:
            grid.add_row("Goal:", Text(step.next_goal, style="bright_white"))

        for act in step.actions:
            params_str = json.dumps(act.params, ensure_ascii=False)
            grid.add_row("Action:", Text(f"{act.action}({params_str})", style="bold magenta"))

        for res in step.results:
            if res.success:
                detail = res.extracted_content or "OK"
                grid.add_row("Result:", Text(f"✓ {detail}", style="green"))
            else:
                detail = res.error or "Failed"
                grid.add_row("Result:", Text(f"✗ {detail}", style="bold red"))

        border_style = "green" if all(r.success for r in step.results) else "red"
        panel = Panel(
            grid,
            title=f"[bold]Step {step.step_number}/{self.max_steps}[/bold]",
            border_style=border_style,
            expand=False,
        )
        self.console.print(panel)


def build_parser() -> argparse.ArgumentParser:
    """Create the argument parser for the `webpilot` CLI."""
    parser = argparse.ArgumentParser(
        prog="webpilot",
        description="WebPilot: Open-source AI browser agent powered by Playwright & LLMs.",
    )
    subparsers = parser.add_subparsers(dest="command")

    # `webpilot run "your task"`
    run_parser = subparsers.add_parser(
        "run",
        help="Run a plain-English browser automation task.",
    )
    run_parser.add_argument(
        "task",
        type=str,
        help="Plain-English task for the browser agent to accomplish.",
    )
    run_parser.add_argument(
        "--model",
        type=str,
        default=None,
        help="Model name or provider/model (e.g. 'gpt-4o', 'gemini/gemini-2.5-flash', 'ollama/llama3.2').",
    )
    run_parser.add_argument(
        "--provider",
        type=str,
        default=None,
        choices=["openai", "anthropic", "gemini", "ollama"],
        help="Explicit LLM provider override.",
    )
    run_parser.add_argument(
        "--headless",
        nargs="?",
        const=True,
        default=True,
        type=_str_to_bool,
        help="Run browser in headless mode (default: True). Pass '--headless false' or '--no-headless' for headful.",
    )
    run_parser.add_argument(
        "--no-headless",
        dest="headless",
        action="store_false",
        help="Run browser with a visible window (headful mode).",
    )
    run_parser.add_argument(
        "--max-steps",
        type=int,
        default=25,
        help="Maximum agent steps before stopping (default: 25).",
    )
    run_parser.add_argument(
        "--output",
        type=str,
        choices=["text", "json"],
        default="text",
        help="Output format: 'text' or 'json' (default: text).",
    )
    run_parser.add_argument(
        "--profile",
        type=str,
        default=None,
        help="Path to local Chrome/Chromium user_data_dir profile to reuse.",
    )
    run_parser.add_argument(
        "--vision",
        action="store_true",
        default=False,
        help="Attach page screenshots to LLM prompts for vision-capable models.",
    )
    run_parser.add_argument(
        "--save-history",
        type=str,
        default=None,
        help="File path to save the AgentHistory JSON after completion.",
    )
    run_parser.add_argument(
        "--allow-domain",
        action="append",
        default=[],
        help="Add an allowed domain pattern (can be specified multiple times).",
    )
    run_parser.add_argument(
        "--block-domain",
        action="append",
        default=[],
        help="Add a blocked domain pattern (can be specified multiple times).",
    )
    run_parser.add_argument(
        "--no-confirm",
        action="store_true",
        default=False,
        help="Disable interactive confirmation prompts for irreversible actions.",
    )

    # `webpilot replay <history_path>`
    replay_parser = subparsers.add_parser(
        "replay",
        help="Replay a saved AgentHistory JSON file without calling the LLM on every step.",
    )
    replay_parser.add_argument("history_path", type=str, help="Path to saved history JSON file.")
    replay_parser.add_argument(
        "--headless",
        nargs="?",
        const=True,
        default=True,
        type=_str_to_bool,
        help="Run browser in headless mode (default: True).",
    )
    replay_parser.add_argument(
        "--no-headless",
        dest="headless",
        action="store_false",
        help="Run browser in headful mode.",
    )
    replay_parser.add_argument(
        "--var",
        action="append",
        default=[],
        help="Template variable substitution in key=value format (repeatable).",
    )
    replay_parser.add_argument(
        "--output",
        type=str,
        choices=["text", "json"],
        default="text",
        help="Output format: 'text' or 'json'.",
    )

    # `webpilot mcp`
    subparsers.add_parser(
        "mcp",
        help="Start WebPilot in MCP (Model Context Protocol) server mode over stdio.",
    )

    return parser


def _interactive_confirmation(
    action_name: str,
    safe_params: dict[str, Any],
    reason: str,
) -> bool:
    """Prompt the user on the terminal before executing a potentially irreversible action."""
    sys.stderr.write(f"\n[SAFETY CONFIRMATION] {reason}\n")
    sys.stderr.write(f"Action: {action_name}({json.dumps(safe_params)})\n")
    sys.stderr.write("Allow this action? [y/N]: ")
    sys.stderr.flush()
    try:
        answer = sys.stdin.readline().strip().lower()
        return answer in ("y", "yes")
    except Exception:
        return False


async def _run_command(args: argparse.Namespace) -> int:
    """Execute `webpilot run` asynchronously."""
    is_json_output = args.output == "json"
    log_console = Console(stderr=is_json_output)
    out_console = Console()

    llm = create_chat_model(provider=args.provider, model=args.model)
    browser_config = BrowserConfig(
        headless=args.headless,
        user_data_dir=args.profile,
        allowed_domains=args.allow_domain,
        blocked_domains=args.block_domain,
    )

    step_logger = RichStepLogger(console=log_console, max_steps=args.max_steps)
    log_console.print(
        Panel(
            f"[bold]Task:[/bold] {args.task}\n"
            f"[bold]Model:[/bold] {llm.provider}/{llm.model} | "
            f"[bold]Headless:[/bold] {args.headless} | "
            f"[bold]Max Steps:[/bold] {args.max_steps}",
            title="[bold cyan]WebPilot Starting[/bold cyan]",
            border_style="cyan",
        )
    )

    async with BrowserSession(browser_config) as browser:
        agent: Agent[Any] = Agent(
            task=args.task,
            llm=llm,
            browser=browser,
            max_steps=args.max_steps,
            use_vision=args.vision,
            require_confirmation=not args.no_confirm,
            confirmation_callback=_interactive_confirmation if not args.no_confirm else None,
            step_callback=step_logger.log_step,
        )
        history = await agent.run()
        if args.save_history:
            saved_path = agent.save_history(args.save_history)
            log_console.print(f"[dim]History saved to {saved_path}[/dim]")

    final_res = history.final_result()

    if is_json_output:
        payload = {
            "task": history.task,
            "success": history.is_successful(),
            "final_result": final_res,
            "steps_taken": len(history.steps),
            "extracted_content": history.extracted_content,
            "errors": history.errors,
            "urls": history.urls(),
            "usage": history.total_usage.model_dump(),
        }
        sys.stdout.write(json.dumps(payload, indent=2, ensure_ascii=False) + "\n")
        sys.stdout.flush()
    else:
        out_console.print(
            Panel(
                str(final_res if final_res is not None else "(No final result produced)"),
                title="[bold green]Final Result[/bold green]"
                if history.is_successful()
                else "[bold yellow]Run Finished[/bold yellow]",
                border_style="green" if history.is_successful() else "yellow",
            )
        )

    return 0 if history.is_done() else 1


async def _replay_command(args: argparse.Namespace) -> int:
    """Execute `webpilot replay` asynchronously."""
    is_json_output = args.output == "json"
    log_console = Console(stderr=is_json_output)
    out_console = Console()

    variables: dict[str, str] = {}
    for pair in args.var:
        if "=" in pair:
            k, v = pair.split("=", 1)
            variables[k.strip()] = v.strip()

    step_logger = RichStepLogger(console=log_console)
    async with BrowserSession(BrowserConfig(headless=args.headless)) as browser:
        agent: Agent[Any] = Agent(
            browser=browser,
            step_callback=step_logger.log_step,
        )
        history = await agent.load_and_rerun(args.history_path, variables=variables)

    final_res = history.final_result()
    if is_json_output:
        payload = {
            "task": history.task,
            "success": history.is_successful(),
            "final_result": final_res,
            "steps_taken": len(history.steps),
            "extracted_content": history.extracted_content,
            "errors": history.errors,
        }
        sys.stdout.write(json.dumps(payload, indent=2, ensure_ascii=False) + "\n")
        sys.stdout.flush()
    else:
        out_console.print(
            Panel(
                str(final_res if final_res is not None else "(Replay finished)"),
                title="[bold green]Replay Result[/bold green]",
                border_style="green",
            )
        )
    return 0


def main(argv: Sequence[str] | None = None) -> int:
    """Main entry point for the `webpilot` CLI."""
    parser = build_parser()
    args = parser.parse_args(argv)

    if args.command == "run":
        return asyncio.run(_run_command(args))
    if args.command == "replay":
        return asyncio.run(_replay_command(args))
    if args.command == "mcp":
        from webpilot.mcp_server import run_mcp_server

        run_mcp_server()
        return 0

    parser.print_help()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
