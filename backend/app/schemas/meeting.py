"""Meeting request and response models."""

from datetime import datetime, timedelta
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from pydantic import BaseModel, Field, field_validator

from app.models import MeetingStatus, MeetingType
from app.schemas.base import ReadModel
from app.utils.time import as_utc, utc_now


class MeetingSettingsCreate(BaseModel):
    waiting_room: bool = False
    mute_on_entry: bool = False
    video_on_entry: bool = True
    allow_join_before_host: bool = True


class MeetingSettingsUpdate(BaseModel):
    waiting_room: bool | None = None
    mute_on_entry: bool | None = None
    video_on_entry: bool | None = None
    allow_join_before_host: bool | None = None


class MeetingSettingsRead(ReadModel):
    id: int
    waiting_room: bool
    mute_on_entry: bool
    video_on_entry: bool
    allow_join_before_host: bool


class InstantMeetingCreate(BaseModel):
    title: str | None = Field(default=None, max_length=200)

    @field_validator("title", mode="before")
    @classmethod
    def trim_title(cls, value: object) -> object:
        return value.strip() or None if isinstance(value, str) else value


class ScheduledMeetingCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    description: str | None = None
    start_time: datetime
    duration_minutes: int = Field(default=40, ge=5, le=1440)
    timezone: str = "UTC"
    passcode: str | None = None
    generate_passcode: bool = False
    settings: MeetingSettingsCreate = Field(default_factory=MeetingSettingsCreate)

    @field_validator("title", mode="before")
    @classmethod
    def nonempty_title(cls, value: object) -> object:
        if not isinstance(value, str):
            return value
        value = value.strip()
        if not value:
            raise ValueError("Title cannot be empty")
        return value

    @field_validator("timezone")
    @classmethod
    def valid_timezone(cls, value: str) -> str:
        try:
            ZoneInfo(value)
        except ZoneInfoNotFoundError as exc:
            raise ValueError("Invalid IANA timezone") from exc
        return value

    @field_validator("start_time")
    @classmethod
    def valid_start_time(cls, value: datetime) -> datetime:
        if value.tzinfo is None:
            raise ValueError("start_time must include a timezone")
        value = as_utc(value)
        if value < utc_now() - timedelta(minutes=1):
            raise ValueError("start_time cannot be in the past")
        return value

    @field_validator("passcode")
    @classmethod
    def trim_passcode(cls, value: str | None) -> str | None:
        return value.strip() or None if value is not None else None


class MeetingUpdate(BaseModel):
    title: str | None = None
    description: str | None = None


class MeetingRead(ReadModel):
    meeting_code: str
    title: str
    description: str | None
    host_id: int
    type: MeetingType
    status: MeetingStatus
    start_time: datetime
    duration_minutes: int
    timezone: str
    passcode: str | None
    created_at: datetime
    ended_at: datetime | None
    settings: MeetingSettingsRead
    invite_link: str


class MeetingSummary(ReadModel):
    meeting_code: str
    title: str
    status: MeetingStatus
    host_id: int
    invite_link: str


class DashboardMeeting(MeetingRead):
    participant_count: int
