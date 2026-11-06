"""Example 2: Form filling with sensitive_data placeholders and custom instructions."""

from __future__ import annotations

import argparse
import asyncio
from pathlib import Path

from webpilot import Agent, BrowserConfig, BrowserSession, create_chat_model


async def main(use_local_fixture: bool = True, headless: bool = True) -> None:
    """Fill out a customer inquiry form using secret placeholders so raw secrets never hit the LLM."""
    fixture_path = (
        Path(__file__).resolve().parent.parent / "tests" / "fixtures" / "test_shop.html"
    ).as_uri()
    target_url = fixture_path if use_local_fixture else "https://httpbin.org/forms/post"

    # Secrets are passed to the LLM only as <secret>customer_email</secret> and <secret>api_token</secret>
    sensitive_data = {
        "customer_email": "alice.engineer@example.com",
        "customer_code": "CORP-SECRET-9941",
    }

    task = (
        f"Navigate to {target_url}, fill the customer name with 'Alice Vance', "
        "enter <secret>customer_email</secret> into the email field, enter "
        "<secret>customer_code</secret> into the coupon/access code field, "
        "select 'Pro Workstation 16' in the laptop dropdown, click the 'Send Inquiry' button, "
        "and return the confirmation message shown on the page."
    )

    llm = create_chat_model()
    async with BrowserSession(BrowserConfig(headless=headless)) as browser:
        agent = Agent(
            task=task,
            llm=llm,
            browser=browser,
            sensitive_data=sensitive_data,
            extend_system_message=(
                "Never click any 'Delete Account' or 'Buy Now' buttons. "
                "Only submit the customer inquiry form."
            ),
            max_steps=10,
        )
        history = await agent.run()
        print("Form Submission Result:", history.final_result())


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Run WebPilot form filling example.")
    parser.add_argument(
        "--live",
        action="store_true",
        help="Run against live httpbin form instead of local fixture.",
    )
    parser.add_argument("--no-headless", action="store_true", help="Show browser window.")
    args = parser.parse_args()
    asyncio.run(main(use_local_fixture=not args.live, headless=not args.no_headless))
