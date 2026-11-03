# Headless Dockerfile for WebPilot (Python 3.12 + uv + Playwright Chromium)
FROM python:3.12-slim-bookworm

ENV DEBIAN_FRONTEND=noninteractive \
    PYTHONUNBUFFERED=1 \
    UV_LINK_MODE=copy \
    WEBPILOT_HEADLESS=true

WORKDIR /app

# Install uv
COPY --from=ghcr.io/astral-sh/uv:latest /uv /uvx /bin/

# Copy project configuration and source
COPY pyproject.toml README.md ./
COPY webpilot ./webpilot
COPY examples ./examples
COPY tests ./tests

# Sync project dependencies and install Chromium + OS dependencies
RUN uv sync --no-dev && \
    uv run playwright install --with-deps chromium

ENTRYPOINT ["uv", "run", "webpilot"]
CMD ["--help"]
