"""Join sessions and participant controls."""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.errors import DomainError
from app.models import Meeting, MeetingStatus, Participant, ParticipantRole, ParticipantStatus, User
from app.schemas.participant import ParticipantCreate, ParticipantUpdate
from app.utils.time import utc_now


def join_meeting(db: Session, meeting: Meeting, user: User, data: ParticipantCreate) -> Participant:
    """Insert a fresh admitted session for every join."""
    if meeting.status == MeetingStatus.ended:
        raise DomainError(410, "This meeting has ended")
    # TODO: Enforce waiting_room and allow_join_before_host when those flows exist.
    # TODO: Validate passcode when passcode protected joins are implemented.
    now = utc_now()
    participant = Participant(
        meeting_id=meeting.id, user_id=user.id, display_name=data.display_name,
        role=ParticipantRole.host if user.id == meeting.host_id else ParticipantRole.participant,
        status=ParticipantStatus.admitted,
        is_muted=meeting.settings.mute_on_entry,
        is_video_off=not meeting.settings.video_on_entry,
        joined_at=now, admitted_at=now,
    )
    db.add(participant)
    if meeting.status == MeetingStatus.scheduled:
        meeting.status = MeetingStatus.live
    db.commit()
    db.refresh(participant)
    return participant


def current_participants(db: Session, meeting: Meeting) -> list[Participant]:
    """Return admitted sessions that have not left."""
    return list(db.scalars(select(Participant).where(Participant.meeting_id == meeting.id, Participant.status == ParticipantStatus.admitted, Participant.left_at.is_(None)).order_by(Participant.joined_at)).all())


def get_participant(db: Session, participant_id: int) -> Participant:
    """Find one join session or raise a domain 404."""
    participant = db.get(Participant, participant_id)
    if participant is None:
        raise DomainError(404, "Participant not found")
    return participant


def update_participant(db: Session, participant: Participant, user: User, data: ParticipantUpdate) -> Participant:
    """Update only the caller's own audio and video state."""
    if participant.user_id != user.id:
        raise DomainError(403, "You can only update your own participant session")
    for key, value in data.model_dump(exclude_unset=True).items():
        if value is not None:
            setattr(participant, key, value)
    db.commit()
    db.refresh(participant)
    return participant


def leave_meeting(db: Session, participant: Participant) -> None:
    """Mark a session as left once; safe for beacon retries."""
    if participant.left_at is None:
        participant.left_at = utc_now()
        db.commit()
