"""WebRTC signaling for admitted participant sessions."""

import json

from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from starlette.concurrency import run_in_threadpool
from sqlalchemy import select

from app.config import settings
from app.database import SessionLocal
from app.models import Meeting, MeetingStatus, Participant, ParticipantStatus
from app.services.signaling_manager import manager

router = APIRouter()


def validate(code: str, pid: int) -> tuple[str, int]:
    with SessionLocal() as db:
        meeting = db.scalar(select(Meeting).where(Meeting.meeting_code == code))
        if meeting and meeting.status == MeetingStatus.ended:
            return "", 4410
        peer = db.get(Participant, pid)
        if (meeting and peer and peer.meeting_id == meeting.id
                and peer.status == ParticipantStatus.admitted and peer.left_at is None):
            return peer.display_name, 0
        return "", 4404


@router.websocket("/ws/meetings/{code}")
async def signaling(ws: WebSocket, code: str) -> None:
    if ws.headers.get("origin") not in settings.allowed_origins:
        await ws.close(1008)
        return
    await ws.accept()  # Browsers can read application close codes after upgrade.
    try:
        pid = int(ws.query_params.get("participant_id", ""))
        if not 0 < pid < 2**63:
            raise ValueError
    except ValueError:
        await ws.close(4404)
        return
    name, error = await run_in_threadpool(validate, code, pid)
    if error:
        await ws.close(error)
        return
    try:
        if not await manager.add(code, pid, name, ws):
            return
        # The meeting may have ended between the initial check and registration.
        _, error = await run_in_threadpool(validate, code, pid)
        if error:
            await ws.close(error)
            return
        while True:
            frame = await ws.receive()
            if frame["type"] == "websocket.disconnect":
                break
            try:
                msg = json.loads(frame.get("text") or "")
            except (ValueError, RecursionError):
                continue
            if not isinstance(msg, dict):
                continue
            kind = msg.get("type")
            target = msg.get("to")
            if kind == "ping":
                await manager.relay(code, pid, ws, {"type": "pong"}, pid)
            elif kind == "state" and all(type(msg.get(k)) is bool for k in ("is_muted", "is_video_off")):
                await manager.relay(code, pid, ws, {"type": kind, "from": pid,
                                    "is_muted": msg["is_muted"], "is_video_off": msg["is_video_off"]}, None)
            elif type(target) is int and target != pid and kind in ("offer", "answer", "ice"):
                key = "candidate" if kind == "ice" else "sdp"
                payload = msg.get(key)
                if not isinstance(payload, dict):
                    continue
                if kind == "ice":
                    if not isinstance(payload.get("candidate"), str):
                        continue
                elif payload.get("type") != kind or not isinstance(payload.get("sdp"), str):
                    continue
                await manager.relay(code, pid, ws, {"type": kind, "from": pid, "to": target, key: payload}, target)
    except WebSocketDisconnect:
        pass
    finally:
        await manager.remove(code, pid, ws)
