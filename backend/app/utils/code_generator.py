"""Generate public meeting codes and passcodes."""

import secrets
import string

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Meeting


def meeting_code(db: Session) -> str:
    """Generate a unique ten digit code with a nonzero first digit."""
    while True:
        code = str(secrets.randbelow(9) + 1) + f"{secrets.randbelow(1_000_000_000):09d}"
        if db.scalar(select(Meeting.id).where(Meeting.meeting_code == code)) is None:
            return code


def passcode() -> str:
    """Generate a six character alphanumeric passcode."""
    alphabet = string.ascii_letters + string.digits
    return "".join(secrets.choice(alphabet) for _ in range(6))
