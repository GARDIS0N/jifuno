# WebPilot

**WebPilot** is an open-source AI browser agent for Python 3.12 that takes a plain-English task, controls a real Chromium browser via Playwright, and returns a validated result.

Inspired by the modular architecture of [`browser-use/browser-use`](https://github.com/browser-use/browser-use), WebPilot provides a clean, strongly typed (Pydantic v2), async-first implementation with multi-provider LLM adapters, DOM simplification, custom action decorators, secret placeholder substitution, deterministic history replay, a Rich-powered CLI, and Model Context Protocol (MCP) server mode.

---

## Features

- **Real Browser Control (`webpilot.browser`)**: Async `BrowserSession` built on Playwright Chromium with headless/headful modes, persistent Chrome profile support (`user_data_dir`), multi-tab management, scrolling, screenshots, and domain allow/block lists.
- **LLM-Friendly DOM Extraction (`webpilot.dom`)**: `DOMExtractor` distills the live DOM into numbered interactive elements (`[1] <button>Search</button>`) with key attributes and visible page text, plus optional base64 screenshots for vision models.
- **Provider-Agnostic LLM Layer (`webpilot.llm`)**: Unified `ChatModel` interface with structured JSON Schema output across **OpenAI**, **Anthropic**, **Google Gemini**, and **Ollama** (local models).
- **Extensible Tool Registry (`webpilot.tools`)**: `@tools.action(description=...)` decorator for custom sync/async tools alongside 12 built-in browser actions (`go_to_url`, `click_element`, `input_text`, `scroll`, `send_keys`, `switch_tab`, `open_tab`, `close_tab`, `extract_content`, `go_back`, `wait`, `done`).
- **Resilient Agent Loop (`webpilot.agent`)**:
  - `observe -> think -> act -> record` loop with automatic context history trimming and transient error retries.
  - **Structured Output**: Pass `Agent(output_model=MyPydanticModel)` to receive a validated Pydantic v2 instance from `history.final_result()`.
  - **Sensitive Data Protection**: Pass credentials in `sensitive_data={...}`; the LLM only sees `<secret>key</secret>` placeholders, which are substituted strictly at execution time and masked from all logs and saved histories.
  - **Deterministic Save & Replay**: Use `agent.save_history(path)` and `await agent.load_and_rerun(path, variables={...})` to replay workflows without calling the LLM on every step.
  - **Safety Confirmation Guard**: Configurable confirmation callback before irreversible actions (purchases, wire transfers, account deletions).
- **Rich CLI & MCP Server**:
  - `webpilot run "your task"` with live Rich panels for each step's thought, action, and result.
  - `webpilot mcp` to expose WebPilot as an MCP tool (`webpilot_run_task`) for Claude Desktop, Cursor, and other AI clients.

---

## Installation

WebPilot uses Python 3.12+ and [`uv`](https://docs.astral.sh/uv/) for package management:

```bash
# 1. Sync dependencies from pyproject.toml (or add to an existing uv project with `uv add webpilot`)
uv sync --all-extras --dev

# 2. Install Playwright Chromium browser binaries
uv run playwright install chromium

# 3. Configure environment variables
cp .env.example .env
```

Set your preferred LLM provider and API key in `.env`:

```ini
WEBPILOT_LLM_PROVIDER=gemini
WEBPILOT_LLM_MODEL=gemini-2.5-flash
GEMINI_API_KEY=your-gemini-api-key
```

---

## Quickstart

```python
import asyncio
from webpilot import Agent, create_chat_model

async def main() -> None:
    agent = Agent(
        task="Find the number of stars on the browser-use GitHub repo",
        llm=create_chat_model(),
        max_steps=10,
    )
    history = await agent.run()
    print("Result:", history.final_result())

asyncio.run(main())
```

### CLI Usage

```bash
# Run a task with Rich live step logging
uv run webpilot run "Find the number of stars on the browser-use GitHub repo" \
  --model gemini/gemini-2.5-flash \
  --headless \
  --max-steps 10

# Emit machine-readable JSON output
uv run webpilot run "Find the top 3 laptops and prices" --output json

# Replay a saved history file with template variables (zero LLM calls)
uv run webpilot replay logs/history.json --var buyer_name="Grace Hopper"

# Start WebPilot as an MCP server over stdio
uv run webpilot mcp
```

---

## 3 Complete Examples

Runnable scripts for all three examples are located in the [`examples/`](./examples/) directory.

### 1. Price Lookup (`examples/price_lookup.py`)

```python
import asyncio
from webpilot import Agent, BrowserConfig, BrowserSession, create_chat_model

async def main() -> None:
    task = (
        "Go to https://webscraper.io/test-sites/e-commerce/allinone/computers/laptops, "
        "find the price and name of the top 3 laptops on this site, and return them as JSON."
    )
    async with BrowserSession(BrowserConfig(headless=True)) as browser:
        agent = Agent(task=task, llm=create_chat_model(), browser=browser, max_steps=12)
        history = await agent.run()
        print(history.final_result())

asyncio.run(main())
```

Run it against the local test store or live site:
```bash
uv run python examples/price_lookup.py --local
```

### 2. Form Filling with `sensitive_data` (`examples/form_filling.py`)

```python
import asyncio
from webpilot import Agent, BrowserConfig, BrowserSession, create_chat_model

async def main() -> None:
    sensitive_data = {
        "customer_email": "alice.engineer@example.com",
        "customer_code": "CORP-SECRET-9941",
    }
    task = (
        "Navigate to the customer inquiry page, fill name 'Alice Vance', "
        "enter <secret>customer_email</secret> into the email field, "
        "enter <secret>customer_code</secret> into the access code field, "
        "select 'Pro Workstation 16', click 'Send Inquiry', and return the confirmation message."
    )
    async with BrowserSession(BrowserConfig(headless=True)) as browser:
        agent = Agent(
            task=task,
            llm=create_chat_model(),
            browser=browser,
            sensitive_data=sensitive_data,
            extend_system_message="Never click Delete Account or Buy Now buttons.",
        )
        history = await agent.run()
        print(history.final_result())

asyncio.run(main())
```

Run it:
```bash
uv run python examples/form_filling.py
```

### 3. Structured Extraction (`examples/structured_extraction.py`)

```python
import asyncio
from pydantic import BaseModel
from webpilot import Agent, BrowserConfig, BrowserSession, create_chat_model

class LaptopItem(BaseModel):
    name: str
    price_usd: float
    specs: str

class TopLaptopsReport(BaseModel):
    store_title: str
    laptops: list[LaptopItem]

async def main() -> None:
    async with BrowserSession(BrowserConfig(headless=True)) as browser:
        agent = Agent(
            task="Open the laptop store and extract the top 3 laptops with USD prices and specs.",
            llm=create_chat_model(),
            browser=browser,
            output_model=TopLaptopsReport,
        )
        history = await agent.run()
        report: TopLaptopsReport = history.final_result()
        for laptop in report.laptops:
            print(f"{laptop.name}: ${laptop.price_usd:,.2f} ({laptop.specs})")

asyncio.run(main())
```

Run it:
```bash
uv run python examples/structured_extraction.py
```

---

## Development & Testing

```bash
# Lint and check formatting with Ruff
uv run ruff check webpilot tests examples

# Run the full pytest test suite
uv run pytest -v
```
