"""Meeting routes."""

from typing import Annotated

from fastapi import APIRouter, Body, Depends, Response, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.models import User
from app.schemas.meeting import DashboardMeeting, InstantMeetingCreate, MeetingRead, ScheduledMeetingCreate
from app.services import meeting_service
from app.services.signaling_manager import manager

router = APIRouter(prefix="/api/meetings", tags=["meetings"])


@router.post("/instant", response_model=MeetingRead, status_code=201)
def instant(db: Annotated[Session, Depends(get_db)], user: Annotated[User, Depends(get_current_user)], data: InstantMeetingCreate = Body(default_factory=InstantMeetingCreate)) -> MeetingRead:
    return meeting_service.meeting_read(meeting_service.create_instant(db, user, data))


@router.post("/schedule", response_model=MeetingRead, status_code=201)
def schedule(data: ScheduledMeetingCreate, db: Annotated[Session, Depends(get_db)], user: Annotated[User, Depends(get_current_user)]) -> MeetingRead:
    return meeting_service.meeting_read(meeting_service.create_scheduled(db, user, data))


@router.get("/upcoming", response_model=list[DashboardMeeting])
def upcoming(db: Annotated[Session, Depends(get_db)], user: Annotated[User, Depends(get_current_user)]) -> list[DashboardMeeting]:
    return meeting_service.dashboard_meetings(db, user, recent=False)


@router.get("/recent", response_model=list[DashboardMeeting])
def recent(db: Annotated[Session, Depends(get_db)], user: Annotated[User, Depends(get_current_user)]) -> list[DashboardMeeting]:
    return meeting_service.dashboard_meetings(db, user, recent=True)


@router.post("/{code}/end", response_model=MeetingRead)
async def end(code: str, db: Annotated[Session, Depends(get_db)], user: Annotated[User, Depends(get_current_user)]) -> MeetingRead:
    meeting = meeting_service.end_meeting(db, meeting_service.get_meeting(db, code), user)
    await manager.close_room(meeting.meeting_code)
    return meeting_service.meeting_read(meeting)


@router.get("/{code:path}", response_model=MeetingRead)
def details(code: str, db: Annotated[Session, Depends(get_db)]) -> MeetingRead:
    return meeting_service.meeting_read(meeting_service.get_meeting(db, code))


@router.delete("/{code:path}", status_code=status.HTTP_204_NO_CONTENT, response_model=None)
def cancel(code: str, db: Annotated[Session, Depends(get_db)], user: Annotated[User, Depends(get_current_user)]) -> Response:
    meeting_service.cancel_meeting(db, meeting_service.get_meeting(db, code), user)
    return Response(status_code=204)
