"""Participant session routes."""

from typing import Annotated

from fastapi import APIRouter, Depends, Response
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user, require_host
from app.errors import DomainError
from app.models import MeetingStatus, ParticipantRole, ParticipantStatus, User
from app.schemas.participant import JoinRead, ParticipantCreate, ParticipantRead, ParticipantUpdate
from app.services import meeting_service, participant_service
from app.services.signaling_manager import manager

router = APIRouter(prefix="/api", tags=["participants"])


@router.post("/meetings/{code:path}/join", response_model=JoinRead, status_code=201)
def join(code: str, data: ParticipantCreate, db: Annotated[Session, Depends(get_db)], user: Annotated[User, Depends(get_current_user)]) -> JoinRead:
    meeting = meeting_service.get_meeting(db, code)
    participant = participant_service.join_meeting(db, meeting, user, data)
    return JoinRead(participant=ParticipantRead.model_validate(participant), meeting=meeting_service.meeting_summary(meeting))


@router.get("/meetings/{code:path}/participants", response_model=list[ParticipantRead])
def participants(code: str, db: Annotated[Session, Depends(get_db)]) -> list[ParticipantRead]:
    meeting = meeting_service.get_meeting(db, code)
    if meeting.status == MeetingStatus.ended:
        raise DomainError(410, "This meeting has ended.")
    return [ParticipantRead.model_validate(row) for row in participant_service.current_participants(db, meeting)]


@router.get("/participants/{participant_id}", response_model=ParticipantRead)
def participant(participant_id: int, db: Annotated[Session, Depends(get_db)]) -> ParticipantRead:
    return ParticipantRead.model_validate(participant_service.get_participant(db, participant_id))


@router.patch("/participants/{participant_id}", response_model=ParticipantRead)
def patch_participant(participant_id: int, data: ParticipantUpdate, db: Annotated[Session, Depends(get_db)], user: Annotated[User, Depends(get_current_user)]) -> ParticipantRead:
    return ParticipantRead.model_validate(participant_service.update_participant(db, participant_service.get_participant(db, participant_id), user, data))


@router.post("/participants/{participant_id}/leave", status_code=204, response_model=None)
def leave(participant_id: int, db: Annotated[Session, Depends(get_db)]) -> Response:
    participant_service.leave_meeting(db, participant_service.get_participant(db, participant_id))
    return Response(status_code=204)


@router.post("/participants/{participant_id}/mute", response_model=ParticipantRead)
async def host_mute(participant_id: int, db: Annotated[Session, Depends(get_db)], user: Annotated[User, Depends(get_current_user)]) -> ParticipantRead:
    participant = participant_service.get_participant(db, participant_id)
    meeting = participant.meeting
    require_host(meeting, user)
    if meeting.status == MeetingStatus.ended:
        raise DomainError(410, "This meeting has ended")
    if participant.role == ParticipantRole.host or participant.status != ParticipantStatus.admitted or participant.left_at is not None:
        raise DomainError(409, "This participant cannot be muted")
    participant.is_muted = True
    db.commit()
    db.refresh(participant)
    await manager.broadcast(meeting.meeting_code, {"type": "host-muted", "participant_id": participant.id})
    return ParticipantRead.model_validate(participant)
