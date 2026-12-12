"""User request and response models."""

from datetime import datetime

from pydantic import BaseModel, Field, field_validator

from app.schemas.base import ReadModel


class UserCreate(BaseModel):
    name: str = "Guest"


class UserUpdate(BaseModel):
    name: str = Field(min_length=1, max_length=50)

    @field_validator("name", mode="before")
    @classmethod
    def trim_name(cls, value: object) -> object:
        if not isinstance(value, str):
            return value
        value = value.strip()
        if not value:
            raise ValueError("Name cannot be empty")
        return value


class UserRead(ReadModel):
    id: int
    name: str
    email: str | None
    avatar_url: str | None
    is_guest: bool
    created_at: datetime
