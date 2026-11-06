"""Example 3: Structured Pydantic output extraction with Agent(output_model=...)."""

from __future__ import annotations

import argparse
import asyncio
from pathlib import Path

from pydantic import BaseModel, Field

from webpilot import Agent, BrowserConfig, BrowserSession, create_chat_model


class LaptopItem(BaseModel):
    """Schema for a single extracted laptop product."""

    name: str = Field(..., description="Full model name of the laptop.")
    price_usd: float = Field(..., description="Numeric price in USD.")
    specs: str = Field(..., description="Hardware specifications summary.")


class TopLaptopsReport(BaseModel):
    """Validated structured report of the top laptops on the page."""

    store_title: str = Field(..., description="Page or store title.")
    laptops: list[LaptopItem] = Field(..., description="Top 3 laptops listed on the page.")


async def main(use_local_fixture: bool = True, headless: bool = True) -> None:
    """Extract laptop listings directly into a validated TopLaptopsReport Pydantic model."""
    fixture_path = (
        Path(__file__).resolve().parent.parent / "tests" / "fixtures" / "test_shop.html"
    ).as_uri()
    target_url = (
        fixture_path
        if use_local_fixture
        else "https://webscraper.io/test-sites/e-commerce/allinone/computers/laptops"
    )

    task = (
        f"Open {target_url}, read the store title and the top 3 laptops with their USD prices "
        "and specs, and finish with the structured output."
    )

    llm = create_chat_model()
    async with BrowserSession(BrowserConfig(headless=headless)) as browser:
        agent = Agent(
            task=task,
            llm=llm,
            browser=browser,
            output_model=TopLaptopsReport,
            max_steps=10,
        )
        history = await agent.run()
        report = history.final_result()
        if isinstance(report, TopLaptopsReport):
            print(f"Store: {report.store_title}")
            for idx, item in enumerate(report.laptops, start=1):
                print(f"  {idx}. {item.name} - ${item.price_usd:,.2f} ({item.specs})")
        else:
            print("Raw result:", report)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Run WebPilot structured extraction example.")
    parser.add_argument(
        "--live", action="store_true", help="Run against live test site instead of local fixture."
    )
    parser.add_argument("--no-headless", action="store_true", help="Show browser window.")
    args = parser.parse_args()
    asyncio.run(main(use_local_fixture=not args.live, headless=not args.no_headless))
