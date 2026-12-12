"""Current visitor routes."""

from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.models import User
from app.schemas.user import UserRead, UserUpdate
from app.services.user_service import update_me

router = APIRouter(prefix="/api", tags=["users"])


@router.get("/me", response_model=UserRead)
def me(user: Annotated[User, Depends(get_current_user)]) -> User:
    return user


@router.patch("/me", response_model=UserRead)
def patch_me(data: UserUpdate, db: Annotated[Session, Depends(get_db)], user: Annotated[User, Depends(get_current_user)]) -> User:
    return update_me(db, user, data)
