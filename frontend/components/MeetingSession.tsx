"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, API, message } from "@/lib/api";
import type { Meeting, Participant } from "@/lib/types";
import { useMediaStream, type Device } from "@/hooks/useMediaStream";
import { useWorkplace } from "./UserProvider";
import { useMeetingLoader } from "@/components/MeetingTransition";
import MeetingStatus from "./MeetingStatus";
import MeetingRoom from "./MeetingRoom";
import { Preview } from "./ParticipantTile";
import Icon from "./Icon";
export default function MeetingSession({ meeting }: { meeting: Meeting }) {
  const router = useRouter(),
    { user, updateName, notify } = useWorkplace(),
    media = useMediaStream(),
    key = "participant:" + meeting.meeting_code;
  const [self, setSelf] = useState<Participant | null>(null),
    [name, setName] = useState(user?.name || ""),
    [audio, setAudio] = useState(false),
    [video, setVideo] = useState(false),
    [terminal, setTerminal] = useState(""),
    [roomAttempt, setRoomAttempt] = useState(0),
    [asked, setAsked] = useState(false),
    [error, setError] = useState(""),
    [joining, setJoining] = useState(false),
    [busy, setBusy] = useState(false);
  useMeetingLoader(joining ? "Joining…" : null);
  const locked = useRef(false),
    lastAudioChange = useRef(0),
    session = useRef<number | null>(null),
    mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    const beacon = () => {
      const id = session.current;
      if (
        id !== null &&
        navigator.sendBeacon(API + "/participants/" + id + "/leave")
      ) {
        session.current = null;
        sessionStorage.removeItem(key);
      }
    };
    const old = sessionStorage.getItem(key);
    if (old) {
      navigator.sendBeacon(API + "/participants/" + Number(old) + "/leave");
      sessionStorage.removeItem(key);
    }
    window.addEventListener("beforeunload", beacon);
    window.addEventListener("pagehide", beacon);
    const restore = (e: PageTransitionEvent) => {
      if (e.persisted) window.location.reload();
    };
    window.addEventListener("pageshow", restore);
    return () => {
      mounted.current = false;
      beacon();
      window.removeEventListener("beforeunload", beacon);
      window.removeEventListener("pagehide", beacon);
      window.removeEventListener("pageshow", restore);
    };
  }, [key]);
  async function run(action: () => Promise<void>) {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (e) {
      setError(message(e));
      if (self) notify(message(e));
    } finally {
      locked.current = false;
      if (mounted.current) setBusy(false);
    }
  }
  async function device(kind: Device, on: boolean) {
    const active = await media.enable(kind, on);
    (kind === "audio" ? setAudio : setVideo)(active);
    return active;
  }
  function toggle(kind: Device) {
    void run(async () => {
      if (kind === "audio") lastAudioChange.current = Date.now();
      const previous = kind === "audio" ? audio : video;
      const active = await device(kind, !previous);
      if (self) {
        try {
          setSelf(
            await api.devices(
              self.id,
              kind === "audio"
                ? { is_muted: !active }
                : { is_video_off: !active },
            ),
          );
          if (!active && !previous)
            notify("Device unavailable. Check browser permissions.");
        } catch (e) {
          await device(kind, previous);
          throw e;
        }
      }
    });
  }
  const hostMute = useCallback((immediate = false) => {
    // A recent local toggle may still be reflected in an older poll response.
    if (!immediate && Date.now() - lastAudioChange.current < 4000) return;
    media.stream?.getAudioTracks().forEach(track => { track.enabled = false; });
    setAudio(false);
    setSelf(current => current && !current.is_muted ? { ...current, is_muted: true } : current);
  }, [media.stream]);
  async function join() {
    if (locked.current) return;
    await run(async () => {
      if (name.trim() !== user?.name) await updateName(name.trim());
      const { participant } = await api.join(meeting.meeting_code, name.trim());
      if (!mounted.current) {
        await api.leave(participant.id);
        return;
      }
      setJoining(true);
      session.current = participant.id;
      sessionStorage.setItem(key, String(participant.id));
      try {
        setSelf(
          await api.devices(participant.id, {
            is_muted: !audio,
            is_video_off: !video,
          }),
        );
      } catch (e) {
        await api.leave(participant.id);
        session.current = null;
        sessionStorage.removeItem(key);
        throw e;
      }
    });
    if (mounted.current) setJoining(false);
  }
  if (terminal) return <MeetingStatus error={terminal} retry={() => window.location.reload()} />;
  if (self)
    return (
      <MeetingRoom
        key={roomAttempt}
        onRejected={(reason) => {
          media.stop();
          setTerminal(reason);
          void api.leave(self.id).then(() => {
            session.current = null;
            sessionStorage.removeItem(key);
          }).catch(() => { /* Pagehide retries the leave beacon. */ });
        }}
        meeting={meeting}
        self={self}
        stream={media.stream}
        busy={busy}
        toggle={toggle}
        onHostMute={hostMute}
        leave={() =>
          run(async () => {
            try { await api.leave(self.id); }
            catch (error) { setRoomAttempt(n => n + 1); throw error; }
            session.current = null;
            sessionStorage.removeItem(key);
            router.replace("/home");
          })
        }
        end={() =>
          run(async () => {
            try { await api.end(meeting.meeting_code); }
            catch (error) { setRoomAttempt(n => n + 1); throw error; }
            session.current = null;
            sessionStorage.removeItem(key);
            router.replace("/home");
          })
        }
      />
    );
  return (
    <main className="prejoin">
      <header className="room-header">
        <Icon name="shield" />
        <strong>{meeting.title}</strong>
      </header>
      <section className="prejoin-card">
        <h1>Ready to join?</h1>
        <p>{meeting.title}</p>
        <div className="preview">
          <Preview stream={media.stream} off={!video} name={name} />
          {asked && (
            <div className="preview-tools">
              {(["audio", "video"] as const).map((k) => (
                <button
                  disabled={busy}
                  key={k}
                  aria-label={"Toggle " + k}
                  onClick={() => toggle(k)}
                >
                  <Icon
                    name={k === "audio" ? "mic" : "video"}
                    off={k === "audio" ? !audio : !video}
                  />
                </button>
              ))}
            </div>
          )}
        </div>
        {!asked ? (
          <>
            <button
              disabled={busy}
              className="primary"
              onClick={() =>
                run(async () => {
                  const override = new URLSearchParams(location.search).get(
                    "video",
                  );
                  await Promise.all([
                    device("audio", !meeting.settings.mute_on_entry),
                    device(
                      "video",
                      override === null
                        ? meeting.settings.video_on_entry
                        : override === "1",
                    ),
                  ]);
                  setAsked(true);
                })
              }
            >
              {busy ? "Opening devices…" : "Use microphone and camera"}
            </button>
            <button
              className="text-link"
              disabled={busy}
              onClick={() => setAsked(true)}
            >
              Continue without microphone and camera
            </button>
          </>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void join();
            }}
          >
            {media.note && <p role="status">{media.note}</p>}
            <label>
              Display name
              <input
                required
                maxLength={50}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
            {error && <p role="alert">{error}</p>}
            <button className="primary" disabled={busy || !name.trim()}>
              {busy ? "Please wait…" : "Join"}
            </button>
          </form>
        )}
        <Link href="/home" className="back-link">
          Back to home
        </Link>
      </section>
    </main>
  );
}
