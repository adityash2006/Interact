"use client";
import { useEffect, useState } from "react";
import { usePeerConnections } from "@/hooks/usePeerConnections";
import { useSignaling } from "@/hooks/useSignaling";
import { useActiveSpeaker } from "@/hooks/useActiveSpeaker";
import { useNow } from "@/hooks/useNow";
import { useParticipants } from "@/hooks/useParticipants";
import { api, message } from "@/lib/api";
import { formatMeetingCode, copyText } from "@/lib/format";
import type { Meeting, Participant } from "@/lib/types";
import { useWorkplace } from "./UserProvider";
import Icon, { type IconName } from "./Icon";
import ParticipantTile, { ParticipantAvatar } from "./ParticipantTile";
import Modal from "./Modal";
import type { Device } from "@/hooks/useMediaStream";
function Tool({
  icon,
  label,
  off,
  onClick,
  disabled,
  title,
}: {
  icon: IconName;
  label: string;
  off?: boolean;
  onClick: () => void;
  disabled?: boolean;
  title?: string;
}) {
  return (
    <button
      disabled={disabled}
      aria-label={label}
      title={title || label}
      onClick={onClick}
    >
      <Icon name={icon} off={off} size={24} />
      <span>{label}</span>
    </button>
  );
}
export default function MeetingRoom({
  meeting,
  self,
  stream,
  toggle,
  onHostMute,
  onRejected,
  leave,
  end,
  busy,
}: {
  meeting: Meeting;
  self: Participant;
  stream: MediaStream | null;
  onRejected: (reason: string) => void;
  toggle: (kind: Device) => void;
  onHostMute: (immediate?: boolean) => void;
  leave: () => Promise<void>;
  end: () => Promise<void>;
  busy: boolean;
}) {
  const { comingSoon, notify } = useWorkplace(),
    { people, error, ended } = useParticipants(meeting.meeting_code),
    now = useNow();
  const [panel, setPanel] = useState(false),
    [confirm, setConfirm] = useState(false),
    [confirmEnd, setConfirmEnd] = useState(false),
    [muting, setMuting] = useState<number | null>(null);
  const signaling = useSignaling(meeting.meeting_code, self.id);
  const mesh = usePeerConnections(stream, self.id, signaling);
  const speaker = useActiveSpeaker(mesh.remoteStreams);
  const { status, send, closeCode, onMessage } = signaling;
  useEffect(() => {
    if (ended) onRejected("This meeting has ended.");
  }, [ended, onRejected]);
  useEffect(() => onMessage(msg => {
    if (msg?.type === "host-muted" && msg.participant_id === self.id) onHostMute(true);
  }), [onMessage, onHostMute, self.id]);
  useEffect(() => {
    const current = people?.find(p => p.id === self.id);
    if (current?.is_muted && !self.is_muted) onHostMute();
  }, [people, self.id, self.is_muted, onHostMute]);
  useEffect(() => {
    if (status === "open") send({ type: "state", is_muted: self.is_muted, is_video_off: self.is_video_off });
  }, [self.is_muted, self.is_video_off, status, send]);
  useEffect(() => {
    if (closeCode === 4409) onRejected("This meeting is full.");
    if (closeCode === 4410) onRejected("This meeting has ended.");
    if (closeCode === 4404) onRejected("This participant session is no longer available.");
  }, [closeCode, onRejected]);
  const list = [self, ...(people || []).filter(p => p.id !== self.id)
    .map(p => ({ ...p, ...mesh.devices.get(p.id) }))];
  const elapsed = Math.max(
    0,
    Math.floor((+now - Date.parse(self.joined_at)) / 1000),
  );
  const timer = [
    Math.floor(elapsed / 3600),
    Math.floor(elapsed / 60) % 60,
    elapsed % 60,
  ]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
  return (
    <main className="room">
      <header className="room-header">
        <Icon name="shield" filled />
        <strong>{meeting.title}</strong>
        <small>
          {formatMeetingCode(meeting.meeting_code)} · {timer}
        </small>
        <button onClick={comingSoon}>
          <Icon name="grid" size={16} /> View
        </button>
      </header>
      {error && (
        <p className="poll-note" role="status">
          {error} Retrying…
        </p>
      )}
      <div className="room-body">
        <section
          aria-label="Participant videos"
          className="tile-grid"
          style={
            {
              "--columns": list.length === 1 ? 1 : list.length <= 4 ? 2 : 3,
            } as React.CSSProperties
          }
        >
          {list.map((p) => (
            <ParticipantTile
              key={p.id}
              name={p.display_name}
              muted={p.is_muted}
              off={p.is_video_off}
              active={speaker === p.id}
              connection={mesh.states.get(p.id)}
              local={p.id === self.id}
              stream={p.id === self.id ? stream : mesh.remoteStreams.get(p.id) ?? null}
              color={p.id === self.id ? 0 : p.user_id}
            />
          ))}
        </section>
        {panel && (
          <aside className="participants" aria-labelledby="participants-title">
            <header>
              <h2 id="participants-title">Participants <span>{list.length}</span></h2>
              <button aria-label="Close participants" onClick={() => setPanel(false)}>×</button>
            </header>
            {!people && !error && <p role="status">Loading participants…</p>}
            <ul className="people-list">
              {list.map(p => (
                <li className="person" key={p.id}>
                  <ParticipantAvatar name={p.display_name} color={p.id === self.id ? 0 : p.user_id} />
                  <div className="person-identity">
                    <strong>{p.display_name}</strong>
                    <small>{p.role === "host" ? "Host" : "Participant"}{p.id === self.id && " · You"}</small>
                  </div>
                  <span role="img" aria-label={p.is_muted ? "Muted" : "Microphone on"} title={p.is_muted ? "Muted" : "Microphone on"}>
                    <Icon name="mic" off={p.is_muted} size={17} />
                  </span>
                  <span role="img" aria-label={p.is_video_off ? "Camera off" : "Camera on"} title={p.is_video_off ? "Camera off" : "Camera on"}>
                    <Icon name="video" off={p.is_video_off} size={17} />
                  </span>
                  {self.role === "host" && p.role !== "host" && (
                    <button
                      className="person-mute"
                      disabled={p.is_muted || muting !== null}
                      aria-label={`Mute ${p.display_name}`}
                      onClick={async () => {
                        setMuting(p.id);
                        try {
                          await api.muteParticipant(p.id);
                        } catch (err) {
                          notify(message(err));
                        } finally {
                          setMuting(null);
                        }
                      }}
                    >
                      {muting === p.id ? "Muting…" : p.is_muted ? "Muted" : "Mute"}
                    </button>
                  )}
                </li>
              ))}
            </ul>
            <footer>
              <button className="primary" onClick={() => copyText(meeting.invite_link, notify)}>
                <Icon name="link" size={16} /> Copy invite link
              </button>
            </footer>
          </aside>
        )}
      </div>
      <footer className="room-tools">
        <div>
          <Tool
            icon="mic"
            label={self.is_muted ? "Unmute" : "Mute"}
            off={self.is_muted}
            disabled={busy}
            onClick={() => toggle("audio")}
          />
          <Tool
            icon="video"
            label={self.is_video_off ? "Start video" : "Stop video"}
            off={self.is_video_off}
            disabled={busy}
            onClick={() => toggle("video")}
          />
        </div>
        <div>
          <Tool
            icon="people"
            label="Participants"
            onClick={() => setPanel(!panel)}
          />
          <Tool
            icon="chat"
            label="Chat"
            title="Coming soon"
            onClick={comingSoon}
          />
          <Tool
            icon="heart"
            label="Reactions"
            title="Coming soon"
            onClick={comingSoon}
          />
          <Tool
            icon="share"
            label="Share screen"
            title="Coming soon"
            onClick={comingSoon}
          />
        </div>
        <Tool icon="leave" label="Leave" onClick={() => { setConfirmEnd(false); setConfirm(true); }} />
      </footer>
      {confirm && (
        <Modal
          title={confirmEnd ? "End meeting for everyone?" : "Leave this meeting?"}
          onClose={() => {
            if (!busy) setConfirm(false);
          }}
        >
          {confirmEnd && <p>Everyone will be disconnected and the meeting will end.</p>}
          <div className="form-buttons meeting-exit-actions">
            <button disabled={busy} onClick={() => setConfirm(false)}>
              Cancel
            </button>
            {confirmEnd ? (
              <button className="danger" disabled={busy} onClick={() => { mesh.close(); signaling.close(); void end(); }}>
                {busy ? "Ending…" : "End meeting"}
              </button>
            ) : (
              <>
                {self.role === "host" && (
                  <button className="danger" disabled={busy} onClick={() => setConfirmEnd(true)}>End for everyone</button>
                )}
                <button className="primary" disabled={busy} onClick={() => { mesh.close(); signaling.close(); void leave(); }}>
                  {busy ? "Please wait…" : "Leave meeting"}
                </button>
              </>
            )}
          </div>
        </Modal>
      )}
    </main>
  );
}
