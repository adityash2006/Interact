# Interact

## 1. Project overview

Interact is a Zoom web client clone built with Next.js, FastAPI, and SQLite. Guests can start an instant meeting, schedule a meeting, or join with a 10-digit meeting ID or invite link. The pre-join screen lets participants choose their display name and media settings before connecting live video and audio through WebRTC.

## 2. Tech stack

| Layer | Implementation |
| --- | --- |
| Frontend | Next.js 16.5.1 (App Router), React 19.3.1, TypeScript `^5`, Tailwind CSS 4.3.3 |
| Backend | FastAPI `>=0.115,<1`, SQLAlchemy `>=2.0,<3`, Uvicorn with standard extras `>=0.30,<1`, Pydantic 2.x |
| Storage | SQLite through Python's built-in SQLite driver. The SQLite runtime version depends on the Python installation. |
| Media | Native browser `getUserMedia`, `RTCPeerConnection`, and WebSocket APIs. No external conferencing SDK. |

## 3. Architecture

The Next.js routes in `frontend/app` cover the landing page, dashboard (/home), scheduling (/schedule), invite links (/join/[code]), and meeting room (/meeting/[code]). Components handle the pre-join and in-call UI. Hooks in `frontend/hooks` manage local devices, signaling, and peer connections.

The browser calls FastAPI through `frontend/lib/api.ts`. In `backend/app`, routers expose the HTTP and WebSocket interfaces, schemas validate API payloads, services implement meeting and participant operations, and SQLAlchemy models map them to SQLite.

| REST resource | Operations |
| --- | --- |
| `/api/me` | Get a guest identity or change the guest's name |
| `/api/meetings` | Create instant or scheduled meetings, list upcoming or recent meetings, look up by code, cancel a scheduled meeting, or end a meeting |
| `/api/meetings/{code}/join` and `/participants` under the same meeting | Create a join session or poll the current roster |
| `/api/participants/{id}` | Read a session, change its media flags, leave, or apply a host mute through the corresponding endpoint |

### WebRTC topology and signaling

Interact uses a **full mesh peer-to-peer topology**. Each browser connects to every other browser. With N participants, each client maintains N−1 peer connections and sends its media to N−1 peers. At six participants that is five connections per browser and 15 across the room. Mesh keeps the server simple for small calls, but each additional peer increases client upload bandwidth and CPU demand. The signaling manager caps each room at **six simultaneously connected participants**, including the host. The REST join creates a database row before this socket limit is checked.

After joining through REST, the browser opens `/ws/meetings/{code}?participant_id={id}`. FastAPI checks the origin and active, admitted session. The newcomer gets a peer list and sends an SDP offer to each existing peer. Each recipient returns an SDP answer. Both sides send ICE candidates as they discover network paths. FastAPI relays each message to its target inside the same room. The signaling server never receives or decodes audio or video. Media travels directly between browsers or through a configured TURN relay.

| WebSocket message | Purpose |
| --- | --- |
| `peers`, `peer-joined`, `peer-left` | Discover connected sessions and maintain the mesh |
| `offer`, `answer`, `ice` | Address a peer with `to`, carrying `sdp` or `candidate`. The relay supplies `from`. |
| `state`, `host-muted` | Notify clients of media state changes and host mute actions |
| `ping`, `pong` | Keep the socket alive at 25-second intervals |

The relay uses close codes 4404 for invalid membership, 4409 for capacity or duplicate sessions, and 4410 when the meeting ends. A duplicate connection closes both sockets. Room membership for signaling lives in one server process. Database polling supplies participant records for the UI.

For meetings at Zoom's scale, a **selective forwarding unit (SFU)** is the natural next architecture. Each client connects to a media server once, and the server forwards selected streams to subscribers. This moves fan-out away from individual participants. Interact does not implement an SFU.

## 4. Database schema

The four tables below use integer primary keys. Types follow the SQLAlchemy models. A question mark marks a nullable column. Enum values are stored as strings.

| Table | Columns and constraints |
| --- | --- |
| `users` | `id INTEGER PK`, `name VARCHAR(50)`, `email VARCHAR(255)? UNIQUE`, `avatar_url VARCHAR(2048)?`, `is_guest BOOLEAN`, `created_at DATETIME` |
| `meetings` | `id INTEGER PK`, `meeting_code VARCHAR(10) UNIQUE`, `title VARCHAR(200)`, `description TEXT?`, `host_id INTEGER FK → users.id`, `type ENUM(instant, scheduled)`, `status ENUM(scheduled, live, ended)`, `start_time DATETIME`, `duration_minutes INTEGER`, `timezone VARCHAR(100)`, `passcode VARCHAR(100)?`, `created_at DATETIME`, `ended_at DATETIME?` |
| `meeting_settings` | `id INTEGER PK`, `meeting_id INTEGER UNIQUE FK → meetings.id`, `waiting_room BOOLEAN` (default false), `mute_on_entry BOOLEAN` (false), `video_on_entry BOOLEAN` (true), `allow_join_before_host BOOLEAN` (true) |
| `participants` | `id INTEGER PK`, `meeting_id INTEGER FK → meetings.id`, `user_id INTEGER FK → users.id`, `display_name VARCHAR(50)`, `role ENUM(host, participant)`, `status ENUM(waiting, admitted, denied, removed)`, `is_muted BOOLEAN`, `is_video_off BOOLEAN`, `joined_at DATETIME`, `admitted_at DATETIME?`, `left_at DATETIME?` |

The public meeting code stays separate from internal foreign keys and remains unique across stored meetings, including ended ones. Each meeting owns one settings row and many participant sessions. Both child relationships cascade on meeting deletion. Session rows preserve attendance across rejoins. An admitted session with an empty `left_at` appears in the current roster.

## 5. Key assumptions

- The assignment requires no login. The first visit creates a guest through `GET /api/me`. The frontend stores the returned user ID in local storage under `interact-user-id` and sends it as `X-User-Id`. The display name is stored in SQLite. This header identifies the browser's guest for convenience and provides no proof of identity.
- **A participant_id identifies one join session.** Each successful join inserts a fresh participant row, even when the same guest rejoins. Keeping guest identity separate lets the app recognize a returning host while giving every WebRTC session its own address, display name, and attendance timestamps.
- Calls assume a small group and a single signaling process. Six connected participants is the mesh limit.
- When joining before the host is disabled, guests receive an error until the host has joined at least once. Hosts can mute another participant, leave individually, or end the meeting for everyone. Participants can unmute themselves.
- Ending a meeting records its end time and sets the leave time of every still-open participant session. Leaving individually keeps the meeting open. Recent lists ended meetings hosted by the current guest or the seeded demo host.

## 6. Setup instructions

Install Git, Python 3.11 or newer, and Node.js 22.13+ in the 22.x line or Node.js 24 with npm. Use two terminals. The examples below use PowerShell.

**Terminal 1 — clone and start FastAPI**

```powershell
git clone https://github.com/adityash2006/Interact.git
cd Interact/backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

On macOS or Linux, use `python3 -m venv .venv` and replace `.\.venv\Scripts\python.exe` with `./.venv/bin/python`. Start Uvicorn from the backend directory. Startup creates the tables in `backend/zoom.db` and seeds demo users, upcoming meetings, and attendance history if the users table is empty. No separate initialization command is required.

**Terminal 2 — start Next.js** (from the cloned repository root)

```powershell
cd frontend
npm install
Copy-Item .env.example .env.local
npm run dev
```

On macOS or Linux, use `cp .env.example .env.local`. The example contains working localhost defaults. The project also declares Bun 1.3.6 and includes a Bun lockfile.

Open [Interact](http://localhost:3000) or the [dashboard](http://localhost:3000/home). Check that the [API health endpoint](http://localhost:8000/health) returns `{"status":"ok"}`. The [interactive API reference](http://localhost:8000/docs) lists request and response schemas.

## 7. Environment variables

All settings are optional for localhost. FastAPI reads the environment or `backend/.env`. Next.js reads `frontend/.env.local` and exposes `NEXT_PUBLIC_*` values to the browser.

| Variable | Default | When to set it |
| --- | --- | --- |
| `DATABASE_URL` | `sqlite:///./zoom.db` | Override the SQLAlchemy database location. Relative SQLite paths resolve from the backend working directory. |
| `FRONTEND_URL` | `http://localhost:3000` | Set the public frontend origin used to generate invite links. |
| `CORS_ORIGINS` | `http://localhost:3000` | Supply comma-separated frontend origins allowed for HTTP CORS and WebSocket connections. |
| `NEXT_PUBLIC_API_URL` | `http://localhost:8000` | Set the backend base URL. The client appends /api. |
| `NEXT_PUBLIC_WS_URL` | API base with ws or wss scheme | Override the signaling base URL when it differs from the API host. |
| `NEXT_PUBLIC_STUN_URL` | `stun:stun.l.google.com:19302` | Override the STUN server for ICE candidate discovery. |
| `NEXT_PUBLIC_TURN_URL` | Unset | Supply a TURN server URL to enable media relay. |
| `NEXT_PUBLIC_TURN_USERNAME` | Unset | Supply the username if required by the configured TURN service. |
| `NEXT_PUBLIC_TURN_CREDENTIAL` | Unset | Supply the credential if required by the configured TURN service. |
| `NEXT_PUBLIC_WEBRTC_DEBUG` | Unset | Set to `1` for peer connection state logs in the browser console. |

## 8. Testing the WebRTC flow

1. Open the dashboard in two separate browser profiles, or in a normal window and a private window. Ordinary tabs in one profile share the guest ID.
2. In the first profile, create a new meeting, allow camera and microphone access, then join. In the second profile, open its invite link or enter its ID and join with a different display name.
3. Confirm each profile shows the other participant's live video and receives audio. Use headphones to avoid feedback. Mute the guest from the host's participant panel and confirm that the guest's microphone turns off.
4. End the meeting for everyone from the host profile. Both clients should leave the room, and the host should see it under Recent.

For a NAT traversal test, use two devices on different networks with a reachable HTTPS frontend, HTTPS API and WSS signaling endpoint. Set the public URLs and allowed frontend origin accordingly. Localhost on each device points back to that device. STUN helps ICE discover a public-facing address. On restrictive networks, test with TURN enabled as well. Browser WebRTC diagnostics show the selected candidate pair and whether media used a relay.

To run the backend API checks from `backend` on Windows, use `.\.venv\Scripts\python.exe -m unittest discover -s tests -v`. These tests complement the two-browser media check.

## 9. Known limitations

- Mesh media is limited to six connected clients per room. Run a single Uvicorn worker because socket membership and relaying are process-local.
- TURN is optional and unconfigured by default. Peers behind restrictive NATs or firewalls may fail to connect.
- Guest IDs are client-supplied. Host checks depend on this identity, so they are unsuitable for authenticated access control.
- Waiting-room and passcode settings are stored, but the join handler does not enforce either. Joining before the host is a separate, enforced setting.
- Chat, reactions, and screen sharing are placeholder controls. The app provides neither chat history nor recording.
- Closing a socket clears signaling presence. Database attendance relies on the leave endpoint, a best-effort browser beacon, or the host ending the meeting. Empty rooms have no automatic expiry.
