"""Meeting creation, lookup, cancellation and dashboard queries."""

from datetime import timedelta

from sqlalchemy import select, update
from sqlalchemy.orm import Session, selectinload

from app.config import settings
from app.errors import DomainError
from app.models import Meeting, MeetingSettings, MeetingStatus, MeetingType, Participant, ParticipantStatus, User
from app.dependencies import require_host
from app.schemas.meeting import DashboardMeeting, InstantMeetingCreate, MeetingRead, MeetingSummary, ScheduledMeetingCreate
from app.utils.code_generator import meeting_code, passcode
from app.utils.code_parser import parse_code
from app.utils.time import as_utc, utc_now


def invite_link(code: str) -> str:
    """Build the public join URL."""
    return f"{settings.frontend_url.rstrip('/')}/join/{code}"


def meeting_read(meeting: Meeting) -> MeetingRead:
    """Serialize a meeting with its public link."""
    return MeetingRead.model_validate({**meeting.__dict__, "settings": meeting.settings, "invite_link": invite_link(meeting.meeting_code)})


def meeting_summary(meeting: Meeting) -> MeetingSummary:
    """Serialize a compact meeting summary."""
    return MeetingSummary.model_validate({**meeting.__dict__, "invite_link": invite_link(meeting.meeting_code)})


def get_meeting(db: Session, code_or_url: str) -> Meeting:
    """Find a meeting by normalized code or invite link."""
    code = parse_code(code_or_url)
    if code is None:
        raise DomainError(404, "Meeting code not found in the supplied value")
    meeting = db.scalar(select(Meeting).options(selectinload(Meeting.settings)).where(Meeting.meeting_code == code))
    if meeting is None:
        raise DomainError(404, "Meeting not found")
    return meeting


def create_instant(db: Session, user: User, data: InstantMeetingCreate) -> Meeting:
    """Create a scheduled instant meeting and default settings."""
    meeting = Meeting(
        meeting_code=meeting_code(db), title=data.title or f"{user.name}'s Meeting",
        host_id=user.id, type=MeetingType.instant, status=MeetingStatus.scheduled,
        start_time=utc_now(), duration_minutes=40, timezone="UTC",
        settings=MeetingSettings(),
    )
    db.add(meeting)
    db.commit()
    db.refresh(meeting)
    return meeting


def create_scheduled(db: Session, user: User, data: ScheduledMeetingCreate) -> Meeting:
    """Create a future meeting with its join settings."""
    meeting = Meeting(
        meeting_code=meeting_code(db), title=data.title, description=data.description,
        host_id=user.id, type=MeetingType.scheduled, status=MeetingStatus.scheduled,
        start_time=data.start_time, duration_minutes=data.duration_minutes,
        timezone=data.timezone, passcode=passcode() if data.generate_passcode else data.passcode,
        settings=MeetingSettings(**data.settings.model_dump()),
    )
    db.add(meeting)
    db.commit()
    db.refresh(meeting)
    return meeting


def cancel_meeting(db: Session, meeting: Meeting, user: User) -> None:
    """Delete a scheduled meeting owned by the caller."""
    if meeting.host_id != user.id:
        raise DomainError(403, "Only the host can cancel this meeting")
    if meeting.status != MeetingStatus.scheduled:
        raise DomainError(409, "Only a scheduled meeting can be canceled")
    db.delete(meeting)
    db.commit()


def end_meeting(db: Session, meeting: Meeting, user: User) -> Meeting:
    """End once and mark every remaining participant as having left."""
    require_host(meeting, user)
    now = utc_now()
    db.execute(update(Meeting).where(
        Meeting.id == meeting.id, Meeting.status != MeetingStatus.ended,
    ).values(status=MeetingStatus.ended, ended_at=now))
    db.execute(update(Participant).where(
        Participant.meeting_id == meeting.id, Participant.left_at.is_(None),
    ).values(left_at=now))
    db.commit()
    db.refresh(meeting)
    return meeting


def dashboard_meetings(db: Session, user: User, recent: bool) -> list[DashboardMeeting]:
    """List demo and caller meetings for the temporary dashboard."""
    # TEMPORARY: Show seeded Alex meetings alongside the caller's own meetings.
    stmt = select(Meeting).options(selectinload(Meeting.settings), selectinload(Meeting.participants)).where(Meeting.host_id.in_((user.id, 1)))
    if recent:
        stmt = stmt.where(Meeting.status == MeetingStatus.ended).order_by(Meeting.ended_at.desc()).limit(20)
    else:
        stmt = stmt.where(Meeting.status.in_((MeetingStatus.scheduled, MeetingStatus.live))).order_by(Meeting.start_time.asc())
    meetings = db.scalars(stmt).all()
    now = utc_now()
    if not recent:
        meetings = [meeting for meeting in meetings if as_utc(meeting.start_time) + timedelta(minutes=meeting.duration_minutes) >= now]
    return [DashboardMeeting.model_validate({**meeting_read(meeting).model_dump(), "participant_count": sum(1 for participant in meeting.participants if participant.status == ParticipantStatus.admitted)}) for meeting in meetings]
