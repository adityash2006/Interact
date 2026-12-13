# Interact frontend

The Next.js App Router frontend uses FastAPI for guest profiles, meeting history, scheduling, and participant presence. WebRTC carries camera and microphone tracks between join sessions. The room refreshes its participant list every three seconds.

## Run locally

From `backend`, activate the project virtual environment, install `requirements.txt`, and run `python -m uvicorn app.main:app --reload --port 8000`. FastAPI initializes its SQLite database on startup.

From `frontend`, run `bun install`, then `bun run dev`. Open [the landing page](http://localhost:3000) or [the dashboard](http://localhost:3000/home).

Copy `.env.example` to `.env.local` to override `NEXT_PUBLIC_API_URL` (default `http://localhost:8000`). Use the backend origin without the `/api` suffix. For a different frontend origin, set the backend's `FRONTEND_URL` for invite links and `CORS_ORIGINS` for browser requests. Camera and microphone access requires localhost or HTTPS.

## Routes

| Path | Screen |
| --- | --- |
| `/` | Landing page with instant meeting and join actions |
| `/home` | Workplace dashboard with Upcoming and Recent meetings |
| `/schedule` | Schedule form and invitation confirmation |
| `/join/[code]` | Validate an invitation and choose a display name |
| `/meeting/[code]` | Preview devices, join the room, view participants, and leave |

Guest identity persists in local storage. Use a separate browser profile to try a second guest. Refreshing the meeting page returns to pre-join. Run `bun run lint` and `bun run build` for frontend checks.

## WebRTC configuration

Set these in `.env.local` and restart Next.js. Public variables are visible in the browser. Use time-limited TURN credentials for a public deployment.

| Variable | Purpose |
| --- | --- |
| NEXT_PUBLIC_API_URL | Backend origin, default http://localhost:8000 |
| NEXT_PUBLIC_WS_URL | Optional signaling origin. Defaults to the API origin with ws or wss. Use wss with HTTPS. |
| NEXT_PUBLIC_STUN_URL | Defaults to stun:stun.l.google.com:19302 |
| NEXT_PUBLIC_TURN_URL | Optional TURN relay for networks that block direct connections |
| NEXT_PUBLIC_TURN_USERNAME / NEXT_PUBLIC_TURN_CREDENTIAL | Credentials issued by the TURN service |
| NEXT_PUBLIC_WEBRTC_DEBUG | Set to 1 for peer connection state logs |

## Test a local call

1. Start FastAPI with one worker and start Next.js as described above. Open localhost:3000 in a browser profile and start an instant meeting. Enable devices in preview and join.
2. Copy the invite link from Participants. Open it in a separate browser profile or private window with separate local storage. Choose a different guest name and join. For a third guest use another independent profile. Headphones help prevent feedback.
3. Verify each guest sees and hears the other guests. Speak in turn to check the green outline. Mute and stop video independently. The remote mic icon and avatar should change, and audio should continue with video off.
4. Join one guest without devices and confirm they receive remote media. Enable their microphone and camera from the toolbar and check the other windows receive them. If autoplay is blocked, click the audio banner.
5. Leave one window. Its stream should disappear immediately and its participant entry on the next poll. Rejoin and verify a fresh stream appears under the new join session.
