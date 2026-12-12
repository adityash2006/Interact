"""Relative demo data for a fresh database."""

from datetime import timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Meeting, MeetingSettings, MeetingStatus, MeetingType, Participant, ParticipantRole, ParticipantStatus, User
from app.utils.time import utc_now


def seed_database(db: Session) -> None:
    """Insert demo users and meetings once when the users table is empty."""
    if db.scalar(select(User.id).limit(1)) is not None:
        return

    users = [
        User(id=1, name="Alex Morgan", email="alex.morgan@example.com", is_guest=False),
        User(name="Sam Rivera", email="sam.rivera@example.com", is_guest=False),
        User(name="Jordan Lee", email="jordan.lee@example.com", is_guest=False),
        User(name="Taylor Kim", email="taylor.kim@example.com", is_guest=False),
        User(name="Casey Patel", email="casey.patel@example.com", is_guest=False),
        User(name="Riley Chen", email="riley.chen@example.com", is_guest=False),
        User(name="Guest One", is_guest=True),
        User(name="Guest Two", is_guest=True),
    ]
    db.add_all(users)
    db.flush()

    now = utc_now()
    upcoming = [
        ("Weekly Team Sync", 1, 30),
        ("Product Design Review", 2, 60),
        ("Client Onboarding Call", 3, 45),
        ("1:1 with Sam", 5, 30),
        ("Sprint Planning", 7, 60),
    ]
    for index, (title, days, duration) in enumerate(upcoming, start=1):
        meeting = Meeting(
            meeting_code=f"10000000{index:02d}", title=title,
            description=f"Demo meeting: {title}", host_id=users[0].id,
            type=MeetingType.scheduled, status=MeetingStatus.scheduled,
            start_time=now + timedelta(days=days), duration_minutes=duration,
            timezone="Asia/Kolkata",
            passcode="ABC123" if index == 3 else None,
            settings=MeetingSettings(waiting_room=index == 2),
        )
        db.add(meeting)

    for index, days_ago in enumerate((1, 3, 5, 8, 11, 14), start=1):
        start = now - timedelta(days=days_ago, hours=1)
        ended = start + timedelta(minutes=45)
        meeting = Meeting(
            meeting_code=f"20000000{index:02d}",
            title=("Weekly Team Sync", "Design Critique", "Client Check-in", "Project Kickoff", "Sprint Retrospective", "Planning Review")[index - 1],
            host_id=users[0].id, type=MeetingType.scheduled, status=MeetingStatus.ended,
            start_time=start, duration_minutes=45, timezone="Asia/Kolkata", ended_at=ended,
            settings=MeetingSettings(),
        )
        db.add(meeting)
        db.flush()
        # The first two meetings include an extra session for a returning user.
        attendees = [users[0], users[1], users[2], users[6 + (index % 2)]]
        if index in (1, 2):
            attendees.append(users[1])
        if index in (3, 4):
            attendees.append(users[3])
        for position, user in enumerate(attendees):
            joined = start + timedelta(minutes=position * 2)
            left = joined + timedelta(minutes=18 if position == 1 and index in (1, 2) else 35)
            db.add(Participant(
                meeting_id=meeting.id, user_id=user.id, display_name=user.name,
                role=ParticipantRole.host if user.id == users[0].id else ParticipantRole.participant,
                status=ParticipantStatus.admitted, is_muted=False, is_video_off=False,
                joined_at=joined, admitted_at=joined, left_at=min(left, ended),
            ))
    db.commit()
