"""Pydantic models for DOM extraction and LLM-friendly page representation."""

from __future__ import annotations

from pydantic import BaseModel, Field

KEY_ATTRIBUTES: tuple[str, ...] = (
    "id",
    "name",
    "type",
    "placeholder",
    "value",
    "href",
    "role",
    "aria-label",
    "title",
    "alt",
    "checked",
    "selected",
    "disabled",
    "required",
    "action",
    "method",
    "options",
)


class DOMElementNode(BaseModel):
    """Represents a single visible interactive element on the page."""

    index: int
    tag: str
    text: str = ""
    attributes: dict[str, str] = Field(default_factory=dict)
    xpath: str = ""
    css_selector: str = ""
    bounding_box: dict[str, float] | None = None
    in_viewport: bool = True

    def format_compact(self) -> str:
        """Render the element as a compact single-line string for LLM consumption."""
        attr_parts: list[str] = []
        for key in KEY_ATTRIBUTES:
            val = self.attributes.get(key)
            if val is not None and val != "":
                # Truncate overly long attribute values (such as long hrefs/data URIs)
                clean_val = " ".join(str(val).split())
                if len(clean_val) > 120:
                    clean_val = clean_val[:117] + "..."
                attr_parts.append(f'{key}="{clean_val}"')

        attr_str = (" " + " ".join(attr_parts)) if attr_parts else ""
        clean_text = " ".join(self.text.split())
        if len(clean_text) > 160:
            clean_text = clean_text[:157] + "..."

        if clean_text:
            return f"[{self.index}] <{self.tag}{attr_str}>{clean_text}</{self.tag}>"
        return f"[{self.index}] <{self.tag}{attr_str} />"


class DOMState(BaseModel):
    """Complete snapshot of the simplified DOM, interactive selector map, and optional screenshot."""

    url: str = "about:blank"
    title: str = ""
    elements: list[DOMElementNode] = Field(default_factory=list)
    selector_map: dict[int, DOMElementNode] = Field(default_factory=dict)
    page_text: str = ""
    screenshot_b64: str | None = None
    pixels_above: int = 0
    pixels_below: int = 0

    def get_element(self, index: int) -> DOMElementNode | None:
        """Look up an interactive element by its 1-based numeric index."""
        if index in self.selector_map:
            return self.selector_map[index]
        for el in self.elements:
            if el.index == index:
                return el
        return None

    def to_compact_text(self, max_text_chars: int = 4000) -> str:
        """Format the DOMState as compact, LLM-friendly text."""
        lines: list[str] = []
        if self.pixels_above > 0:
            lines.append(
                f"... ({self.pixels_above} pixels above viewport - scroll up to see more) ..."
            )

        if self.elements:
            lines.append("Interactive Elements:")
            for el in self.elements:
                lines.append(el.format_compact())
        else:
            lines.append("Interactive Elements: (none found)")

        if self.pixels_below > 0:
            lines.append(
                f"... ({self.pixels_below} pixels below viewport - scroll down to see more) ..."
            )

        if self.page_text.strip():
            trimmed = self.page_text.strip()
            if len(trimmed) > max_text_chars:
                trimmed = trimmed[:max_text_chars] + "\n...[truncated]"
            lines.append("\nVisible Page Text:")
            lines.append(trimmed)

        return "\n".join(lines)
