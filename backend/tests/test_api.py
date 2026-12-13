"""Core API behavior against a fresh SQLite database."""

import os
import tempfile
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path

from fastapi.testclient import TestClient

_tmp = tempfile.TemporaryDirectory()
os.environ["DATABASE_URL"] = f"sqlite:///{Path(_tmp.name, 'test.db').as_posix()}"

from app.main import app  # noqa: E402
from app.database import engine  # noqa: E402
from app.utils.code_parser import parse_code  # noqa: E402


class ApiTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.client_context = TestClient(app)
        cls.client = cls.client_context.__enter__()

    @classmethod
    def tearDownClass(cls) -> None:
        cls.client_context.__exit__(None, None, None)
        engine.dispose()
        _tmp.cleanup()

    def test_identity_meetings_and_sessions(self) -> None:
        client = self.client
        self.assertEqual(client.get("/health").json(), {"status": "ok"})
        guest = client.get("/api/me").json()
        self.assertTrue(guest["is_guest"])
        self.assertNotEqual(guest["id"], 1)
        headers = {"X-User-Id": str(guest["id"])}
        self.assertEqual(client.patch("/api/me", headers=headers, json={"name": "  Robin  "}).json()["name"], "Robin")
        self.assertEqual(len(client.get("/api/meetings/upcoming", headers=headers).json()), 5)
        self.assertEqual(len(client.get("/api/meetings/recent", headers=headers).json()), 6)

        created_response = client.post("/api/meetings/instant", headers=headers, json={})
        self.assertEqual(created_response.status_code, 201, created_response.text)
        created = created_response.json()
        code = created["meeting_code"]
        self.assertEqual(created["title"], "Robin's Meeting")
        self.assertEqual(created["status"], "scheduled")
        self.assertTrue(created["start_time"].endswith("Z"))
        self.assertEqual(client.get(f"/api/meetings/{code}").status_code, 200)

        first = client.post(f"/api/meetings/{code}/join", headers=headers, json={"display_name": "Robin"})
        self.assertEqual(first.status_code, 201, first.text)
        first_id = first.json()["participant"]["id"]
        self.assertEqual(first.json()["participant"]["role"], "host")
        second = client.post(f"/api/meetings/{code}/join", headers=headers, json={"display_name": "Robin"})
        self.assertNotEqual(second.json()["participant"]["id"], first_id)
        self.assertEqual(len(client.get(f"/api/meetings/{code}/participants").json()), 2)
        self.assertEqual(client.get(f"/api/meetings/{code}").json()["status"], "live")
        self.assertEqual(client.delete(f"/api/meetings/{code}", headers=headers).status_code, 409)

        stranger = client.get("/api/me").json()
        stranger_headers = {"X-User-Id": str(stranger["id"])}
        self.assertEqual(client.patch(f"/api/participants/{first_id}", headers=stranger_headers, json={"is_muted": True}).status_code, 403)
        self.assertTrue(client.patch(f"/api/participants/{first_id}", headers=headers, json={"is_muted": True}).json()["is_muted"])
        self.assertEqual(client.post(f"/api/participants/{first_id}/leave").status_code, 204)
        self.assertEqual(client.post(f"/api/participants/{first_id}/leave").status_code, 204)
        self.assertEqual(len(client.get(f"/api/meetings/{code}/participants").json()), 1)

    def test_signaling_membership_and_relay(self) -> None:
        from contextlib import ExitStack
        from starlette.websockets import WebSocketDisconnect

        client = self.client
        origin = {"origin": "http://localhost:3000"}
        code = client.post("/api/meetings/instant", json={}).json()["meeting_code"]

        def join(name):
            return client.post(f"/api/meetings/{code}/join", json={"display_name": name}).json()["participant"]["id"]

        def socket(pid, room=code):
            return client.websocket_connect(f"/ws/meetings/{room}?participant_id={pid}", headers=origin)

        def closed(ws, expected):
            with self.assertRaises(WebSocketDisconnect) as exc:
                ws.receive_json()
            self.assertEqual(exc.exception.code, expected)

        a, b = join("Alice"), join("Bob")
        with socket(a, "unknown") as invalid:
            closed(invalid, 4404)
        with socket(a) as first:
            self.assertEqual(first.receive_json(), {"type": "peers", "peers": []})
            with socket(b) as second:
                self.assertEqual(second.receive_json()["peers"], [{"participant_id": a, "display_name": "Alice"}])
                self.assertEqual(first.receive_json()["type"], "peer-joined")
                second.send_text("invalid JSON")
                second.send_json({"type": "offer", "to": a, "from": a, "sdp": {"type": "offer", "sdp": "example"}})
                self.assertEqual(first.receive_json()["from"], b)
                first.send_json({"type": "state", "is_muted": True, "is_video_off": False})
                self.assertEqual(second.receive_json()["from"], a)
            self.assertEqual(first.receive_json(), {"type": "peer-left", "participant_id": b})
            with ExitStack() as stack:
                for i in range(5):
                    peer = stack.enter_context(socket(join(f"Guest {i}")))
                    self.assertEqual(len(peer.receive_json()["peers"]), i + 1)
                with socket(b) as full:
                    closed(full, 4409)
        self.assertIsNone(client.get(f"/api/participants/{a}").json()["left_at"])
        with socket(a) as old:
            old.receive_json()
            with socket(a) as duplicate:
                closed(duplicate, 4409)
            closed(old, 4409)

        client.post(f"/api/participants/{a}/leave")
        with socket(a) as left:
            closed(left, 4404)
        other = client.post("/api/meetings/instant", json={}).json()["meeting_code"]
        with socket(b, other) as wrong_meeting:
            closed(wrong_meeting, 4404)
        with self.assertRaises(WebSocketDisconnect) as denied:
            with client.websocket_connect(f"/ws/meetings/{code}?participant_id={b}",
                                          headers={"origin": "http://unknown.test"}):
                self.fail("Unexpected origin admitted")
        self.assertEqual(denied.exception.code, 1008)
        ended = client.get("/api/meetings/recent").json()[0]["meeting_code"]
        with socket(b, ended) as finished:
            closed(finished, 4410)

    def test_join_before_host_and_host_mute(self) -> None:
        client = self.client
        host = client.get("/api/me").json()
        guest = client.get("/api/me").json()
        host_headers = {"X-User-Id": str(host["id"])}
        guest_headers = {"X-User-Id": str(guest["id"])}
        start = (datetime.now(timezone.utc) + timedelta(hours=1)).isoformat()
        meeting = client.post("/api/meetings/schedule", headers=host_headers, json={
            "title": "Host controls", "start_time": start,
            "settings": {"allow_join_before_host": False},
        }).json()
        code = meeting["meeting_code"]
        blocked = client.post(f"/api/meetings/{code}/join", headers=guest_headers, json={"display_name": "Guest"})
        self.assertEqual(blocked.status_code, 403)
        self.assertIn("host hasn't joined", blocked.json()["detail"])
        self.assertEqual(client.get(f"/api/meetings/{code}/participants").json(), [])
        self.assertEqual(client.get(f"/api/meetings/{code}").json()["status"], "scheduled")

        host_session = client.post(f"/api/meetings/{code}/join", headers=host_headers, json={"display_name": "Host"}).json()["participant"]
        guest_session = client.post(f"/api/meetings/{code}/join", headers=guest_headers, json={"display_name": "Guest"}).json()["participant"]
        target = guest_session["id"]
        self.assertEqual(client.post(f"/api/participants/{target}/mute", headers=guest_headers).status_code, 403)
        self.assertEqual(client.post(f"/api/participants/{host_session['id']}/mute", headers=host_headers).status_code, 409)
        with client.websocket_connect(f"/ws/meetings/{code}?participant_id={target}", headers={"origin": "http://localhost:3000"}) as ws:
            ws.receive_json()
            self.assertTrue(client.post(f"/api/participants/{target}/mute", headers=host_headers).json()["is_muted"])
            self.assertEqual(ws.receive_json(), {"type": "host-muted", "participant_id": target})
        self.assertFalse(client.patch(f"/api/participants/{target}", headers=guest_headers, json={"is_muted": False}).json()["is_muted"])
        client.post(f"/api/participants/{target}/leave")
        self.assertEqual(client.post(f"/api/participants/{target}/mute", headers=host_headers).status_code, 409)
        client.post(f"/api/participants/{host_session['id']}/leave")
        self.assertEqual(client.post(f"/api/meetings/{code}/join", headers=guest_headers, json={"display_name": "Guest"}).status_code, 201)

        open_meeting = client.post("/api/meetings/schedule", headers=host_headers, json={
            "title": "Open", "start_time": start, "settings": {"allow_join_before_host": True},
        }).json()
        self.assertEqual(client.post(f"/api/meetings/{open_meeting['meeting_code']}/join", headers=guest_headers, json={"display_name": "Guest"}).status_code, 201)

    def test_end_meeting_closes_room_and_is_idempotent(self) -> None:
        from starlette.websockets import WebSocketDisconnect

        client = self.client
        host = client.get("/api/me").json()
        guest = client.get("/api/me").json()
        host_headers = {"X-User-Id": str(host["id"])}
        guest_headers = {"X-User-Id": str(guest["id"])}
        meeting = client.post("/api/meetings/instant", headers=host_headers, json={}).json()
        code = meeting["meeting_code"]
        host_session = client.post(f"/api/meetings/{code}/join", headers=host_headers, json={"display_name": "Host"}).json()["participant"]
        guest_session = client.post(f"/api/meetings/{code}/join", headers=guest_headers, json={"display_name": "Guest"}).json()["participant"]
        endpoint = f"/api/meetings/{code}/end"
        self.assertEqual(client.post(endpoint, headers=guest_headers).status_code, 403)
        with client.websocket_connect(f"/ws/meetings/{code}?participant_id={host_session['id']}", headers={"origin": "http://localhost:3000"}) as host_ws:
            host_ws.receive_json()
            with client.websocket_connect(f"/ws/meetings/{code}?participant_id={guest_session['id']}", headers={"origin": "http://localhost:3000"}) as guest_ws:
                guest_ws.receive_json()
                host_ws.receive_json()
                ended = client.post(endpoint, headers=host_headers)
                self.assertEqual(ended.status_code, 200, ended.text)
                self.assertEqual(ended.json()["status"], "ended")
                ended_at = ended.json()["ended_at"]
                self.assertIsNotNone(ended_at)
                for ws in (host_ws, guest_ws):
                    with self.assertRaises(WebSocketDisconnect) as closed:
                        ws.receive_json()
                    self.assertEqual(closed.exception.code, 4410)
        self.assertEqual(client.get(f"/api/meetings/{code}/participants").status_code, 410)
        for participant in (host_session, guest_session):
            self.assertIsNotNone(client.get(f"/api/participants/{participant['id']}").json()["left_at"])
        self.assertEqual(client.post(endpoint, headers=host_headers).json()["ended_at"], ended_at)
        self.assertEqual(client.post(f"/api/meetings/{code}/join", headers=guest_headers, json={"display_name": "Guest"}).status_code, 410)
        self.assertIn(code, [row["meeting_code"] for row in client.get("/api/meetings/recent", headers=host_headers).json()])

    def test_validation_and_cancel(self) -> None:
        client = self.client
        guest = client.get("/api/me").json()
        headers = {"X-User-Id": str(guest["id"])}
        self.assertEqual(client.get("/api/meetings/no-code").status_code, 404)
        self.assertEqual(client.post("/api/meetings/schedule", headers=headers, json={"title": " ", "start_time": "2030-01-01T00:00:00Z"}).status_code, 422)
        created = client.post("/api/meetings/instant", headers=headers, json={}).json()
        code = created["meeting_code"]
        self.assertEqual(client.delete(f"/api/meetings/{code}").status_code, 403)
        self.assertEqual(client.delete(f"/api/meetings/{code}", headers=headers).status_code, 204)
        self.assertEqual(client.get(f"/api/meetings/{code}").status_code, 404)

    def test_schedule_parser_cors_and_seed_idempotence(self) -> None:
        client = self.client
        guest = client.get("/api/me").json()
        headers = {"X-User-Id": str(guest["id"])}
        start = (datetime.now(timezone.utc) + timedelta(days=2)).isoformat()
        response = client.post("/api/meetings/schedule", headers=headers, json={
            "title": "  Design Review  ", "start_time": start,
            "duration_minutes": 60, "timezone": "Asia/Kolkata",
            "generate_passcode": True,
            "settings": {"waiting_room": True, "mute_on_entry": True, "video_on_entry": False},
        })
        self.assertEqual(response.status_code, 201, response.text)
        meeting = response.json()
        code = meeting["meeting_code"]
        self.assertEqual(meeting["title"], "Design Review")
        self.assertEqual(len(meeting["passcode"]), 6)
        self.assertTrue(meeting["settings"]["waiting_room"])
        self.assertEqual(parse_code(f"https://example.test/j/{code[:3]}-{code[3:6]}-{code[6:]}"), code)
        self.assertEqual(client.get(f"/api/meetings/{code[:3]}-{code[3:6]}-{code[6:]}").json()["meeting_code"], code)
        self.assertEqual(client.get(f"/api/meetings/{meeting['invite_link']}").json()["meeting_code"], code)
        joined_response = client.post(f"/api/meetings/{meeting['invite_link']}/join", headers=headers, json={"display_name": "Host"})
        self.assertEqual(joined_response.status_code, 201, joined_response.text)
        joined = joined_response.json()
        self.assertTrue(joined["participant"]["is_muted"])
        self.assertTrue(joined["participant"]["is_video_off"])
        self.assertEqual(client.post(f"/api/participants/{joined['participant']['id']}/leave", headers={"Origin": "http://localhost:3000"}).headers.get("access-control-allow-origin"), "http://localhost:3000")

        from app.database import SessionLocal
        from app.seed import seed_database
        from sqlalchemy import func, select
        from app.models import User

        with SessionLocal() as db:
            before = db.scalar(select(func.count()).select_from(User))
            seed_database(db)
            after = db.scalar(select(func.count()).select_from(User))
        self.assertEqual(before, after)


if __name__ == "__main__":
    unittest.main()
