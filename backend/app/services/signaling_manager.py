"""In-memory mesh signaling. Run one uvicorn worker per deployment."""

import asyncio

from fastapi import WebSocket, WebSocketDisconnect


class SignalingManager:
    def __init__(self) -> None:
        self.rooms: dict[str, dict[int, WebSocket]] = {}
        self.lock = asyncio.Lock()

    async def _send(self, socket: WebSocket, message: dict) -> None:
        try:
            await asyncio.wait_for(socket.send_json(message), timeout=3)
        except (TimeoutError, RuntimeError, WebSocketDisconnect, OSError):
            pass  # The receive loop handles disconnect cleanup.

    async def _broadcast(self, room: dict, sender: int, message: dict) -> None:
        await asyncio.gather(*(self._send(ws, message) for pid, ws in room.items() if pid != sender))

    async def add(self, code: str, pid: int, name: str, ws: WebSocket) -> bool:
        async with self.lock:
            room = self.rooms.setdefault(code, {})
            if pid in room:
                old = room.pop(pid)
                try:
                    await old.close(4409, "Duplicate session")
                except (RuntimeError, WebSocketDisconnect, OSError):
                    pass  # The old transport may already be closing.
                await self._broadcast(room, pid, {"type": "peer-left", "participant_id": pid})
                if not room:
                    del self.rooms[code]
                await ws.close(4409, "Duplicate session")
                return False
            if len(room) >= 6:
                await ws.close(4409, "Meeting full")
                return False
            peers = [{"participant_id": key, "display_name": peer.state.display_name}
                     for key, peer in room.items()]
            ws.state.display_name = name
            room[pid] = ws
            await self._send(ws, {"type": "peers", "peers": peers})
            await self._broadcast(room, pid, {"type": "peer-joined", "participant_id": pid, "display_name": name})
            return True

    async def remove(self, code: str, pid: int, ws: WebSocket) -> None:
        async with self.lock:
            room = self.rooms.get(code)
            if room and room.get(pid) is ws:
                del room[pid]
                await self._broadcast(room, pid, {"type": "peer-left", "participant_id": pid})
                if not room:
                    del self.rooms[code]

    async def broadcast(self, code: str, message: dict) -> None:
        async with self.lock:
            await self._broadcast(self.rooms.get(code, {}), -1, message)

    async def close_room(self, code: str) -> None:
        async with self.lock:
            room = self.rooms.pop(code, {})
            for ws in room.values():
                try:
                    await ws.close(4410, "Meeting ended")
                except (RuntimeError, WebSocketDisconnect, OSError):
                    pass

    async def relay(self, code: str, pid: int, ws: WebSocket, message: dict, target: int | None) -> None:
        async with self.lock:
            room = self.rooms.get(code, {})
            if room.get(pid) is not ws:
                return
            if target is None:
                await self._broadcast(room, pid, message)
            elif target in room:
                await self._send(room[target], message)


manager = SignalingManager()
