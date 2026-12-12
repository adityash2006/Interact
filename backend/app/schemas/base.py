"""Common response serialization."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, field_serializer, field_validator

from app.utils.time import as_utc


class ReadModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    @field_validator("*", mode="before")
    @classmethod
    def normalize_datetime(cls, value: object) -> object:
        return as_utc(value) if isinstance(value, datetime) else value

    @field_serializer("*", when_used="json")
    def serialize_datetime(self, value: object) -> object:
        if isinstance(value, datetime):
            return as_utc(value).isoformat().replace("+00:00", "Z")
        return value
