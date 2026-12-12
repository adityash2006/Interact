"""Visitor identity operations."""

from sqlalchemy.orm import Session

from app.models import User
from app.schemas.user import UserUpdate


def get_or_create_user(db: Session, user_id: str | None) -> User:
    """Get a known visitor or create a separate guest."""
    user = db.get(User, int(user_id)) if user_id and user_id.isdecimal() else None
    if user is not None:
        return user
    user = User(name="Guest", email=None, is_guest=True)
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def update_me(db: Session, user: User, data: UserUpdate) -> User:
    """Change the caller's display name."""
    user.name = data.name
    db.commit()
    db.refresh(user)
    return user
