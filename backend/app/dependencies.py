"""Caller identity dependencies."""

from typing import Annotated

from fastapi import Depends, Header
from sqlalchemy.orm import Session

from app.database import get_db
from app.errors import DomainError
from app.models import Meeting, User
from app.services.user_service import get_or_create_user


def get_current_user(
    db: Annotated[Session, Depends(get_db)],
    x_user_id: Annotated[str | None, Header()] = None,
) -> User:
    """Resolve the visitor or create their guest identity."""
    return get_or_create_user(db, x_user_id)


def require_host(meeting: Meeting, current_user: User) -> None:
    """Require the meeting's host identity."""
    if meeting.host_id != current_user.id:
        raise DomainError(403, "Only the host can perform this action")
