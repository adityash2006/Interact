# Zoom clone backend

FastAPI and SQLite API for visitors, meetings, and join sessions. No login or media transport is included.

## Run locally

```powershell
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload
```

The API is at `http://127.0.0.1:8000`; interactive docs are at `/docs`. Startup creates the SQLite tables and seeds demo data when the users table is empty.

Run the API checks with `python -m unittest discover -s tests -v`.

## Environment

| Variable | Default | Meaning |
| --- | --- | --- |
| `DATABASE_URL` | `sqlite:///./zoom.db` | SQLAlchemy database URL |
| `FRONTEND_URL` | `http://localhost:3000` | Base used for invite links |
| `CORS_ORIGINS` | `http://localhost:3000` | Comma separated allowed origins |

Set these as environment variables or in `backend/.env`. Start Uvicorn from the `backend` directory so the default database path is stable.

## Identity and routes

Call `GET /api/me` without a header to create a guest, store its returned `id`, then send it as `X-User-Id` for later requests. Unknown IDs create a new guest. Alex Morgan is only the demo meeting host, not the default caller.

| Method | Path | Purpose |
| --- | --- | --- |
| GET, PATCH | `/api/me` | Read or rename visitor |
| POST | `/api/meetings/instant`, `/api/meetings/schedule` | Create meeting |
| GET | `/api/meetings/upcoming`, `/api/meetings/recent`, `/api/meetings/{code}` | List or read meetings |
| DELETE | `/api/meetings/{code}` | Cancel owned scheduled meeting |
| POST | `/api/meetings/{code}/join` | Create a join session |
| GET | `/api/meetings/{code}/participants`, `/api/participants/{id}` | Read participants |
| PATCH | `/api/participants/{id}` | Change own mute or video state |
| POST | `/api/participants/{id}/leave` | Leave with no body or auth header, suitable for `sendBeacon` |
| GET | `/health` | Health check |

Join currently admits everyone. Stored passcodes, waiting room, and join-before-host settings are reserved for later enforcement. The temporary dashboard also shows Alex's demo meetings to every visitor.
