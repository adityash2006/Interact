"""Per meeting join defaults."""

from __future__ import annotations

from sqlalchemy import Boolean, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class MeetingSettings(Base):
    __tablename__ = "meeting_settings"

    id: Mapped[int] = mapped_column(primary_key=True)
    meeting_id: Mapped[int] = mapped_column(ForeignKey("meetings.id", ondelete="CASCADE"), unique=True)
    waiting_room: Mapped[bool] = mapped_column(Boolean, default=False, server_default="0")
    mute_on_entry: Mapped[bool] = mapped_column(Boolean, default=False, server_default="0")
    video_on_entry: Mapped[bool] = mapped_column(Boolean, default=True, server_default="1")
    allow_join_before_host: Mapped[bool] = mapped_column(Boolean, default=True, server_default="1")

    meeting: Mapped["Meeting"] = relationship("Meeting", back_populates="settings")
