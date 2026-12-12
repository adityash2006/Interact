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
