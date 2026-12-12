"""Parse meeting codes from raw text or invite links."""

import re


def parse_code(value: str) -> str | None:
    """Return a normalized ten digit code if present."""
    match = re.search(r"(?<!\d)([1-9](?:[\s-]*\d){9})(?![\s-]*\d)", value)
    return re.sub(r"[\s-]", "", match.group(1)) if match else None
