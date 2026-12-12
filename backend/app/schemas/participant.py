"""Participant request and response models."""

from datetime import datetime

from pydantic import BaseModel, Field, field_validator

from app.models import ParticipantRole, ParticipantStatus
from app.schemas.base import ReadModel
from app.schemas.meeting import MeetingSummary


class ParticipantCreate(BaseModel):
    display_name: str = Field(min_length=1, max_length=50)

    @field_validator("display_name", mode="before")
    @classmethod
    def trim_display_name(cls, value: object) -> object:
        if not isinstance(value, str):
            return value
        value = value.strip()
        if not value:
            raise ValueError("Display name cannot be empty")
        return value


class ParticipantUpdate(BaseModel):
    is_muted: bool | None = None
    is_video_off: bool | None = None


class ParticipantRead(ReadModel):
    id: int
    meeting_id: int
    user_id: int
    display_name: str
    role: ParticipantRole
    status: ParticipantStatus
    is_muted: bool
    is_video_off: bool
    joined_at: datetime
    admitted_at: datetime | None
    left_at: datetime | None


class JoinRead(ReadModel):
    participant: ParticipantRead
    meeting: MeetingSummary
