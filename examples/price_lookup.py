"""Example 1: Laptop price lookup returning the top 3 laptops as JSON."""

from __future__ import annotations

import argparse
import asyncio
from pathlib import Path

from webpilot import Agent, BrowserConfig, BrowserSession, create_chat_model


async def main(use_local_fixture: bool = False, headless: bool = True) -> None:
    """Find the price of the top 3 laptops and return them as JSON."""
    fixture_path = (
        Path(__file__).resolve().parent.parent / "tests" / "fixtures" / "test_shop.html"
    ).as_uri()
    target_url = (
        fixture_path
        if use_local_fixture
        else "https://webscraper.io/test-sites/e-commerce/allinone/computers/laptops"
    )

    task = (
        f"Go to {target_url}, find the price and name of the top 3 laptops on this site, "
        "and return them as a JSON array of objects with keys 'name', 'price', and 'specs'."
    )

    llm = create_chat_model()
    async with BrowserSession(BrowserConfig(headless=headless)) as browser:
        agent = Agent(
            task=task,
            llm=llm,
            browser=browser,
            max_steps=12,
        )
        history = await agent.run()
        print("Final Result:\n", history.final_result())


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Run WebPilot laptop price lookup example.")
    parser.add_argument("--local", action="store_true", help="Run against local HTML test fixture.")
    parser.add_argument("--no-headless", action="store_true", help="Show browser window.")
    args = parser.parse_args()
    asyncio.run(main(use_local_fixture=args.local, headless=not args.no_headless))
