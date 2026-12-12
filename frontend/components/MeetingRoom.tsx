"use client";
import { useState } from "react";
import { useNow } from "@/hooks/useNow";
import { useParticipants } from "@/hooks/useParticipants";
import { formatMeetingCode, copyText } from "@/lib/format";
import type { Meeting, Participant } from "@/lib/types";
import { useWorkplace } from "./UserProvider";
import Icon, { type IconName } from "./Icon";
import ParticipantTile from "./ParticipantTile";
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
  leave,
  busy,
}: {
  meeting: Meeting;
  self: Participant;
  stream: MediaStream | null;
  toggle: (kind: Device) => void;
  leave: () => Promise<void>;
  busy: boolean;
}) {
  const { comingSoon, notify } = useWorkplace(),
    { people, error } = useParticipants(meeting.meeting_code),
    now = useNow();
  const [panel, setPanel] = useState(false),
    [confirm, setConfirm] = useState(false);
  const list = [self, ...(people || []).filter((p) => p.id !== self.id)];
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
        <Icon name="shield" />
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
              stream={p.id === self.id ? stream : null}
              color={p.id === self.id ? 0 : p.user_id}
            />
          ))}
        </section>
        {panel && (
          <aside className="participants">
            <header>
              <h2>Participants ({list.length})</h2>
              <button
                aria-label="Close participants"
                onClick={() => setPanel(false)}
              >
                ×
              </button>
            </header>
            {!people && !error && <p>Loading participants…</p>}
            {list.map((p) => (
              <div className="person" key={p.id}>
                <b>{p.display_name[0].toUpperCase()}</b>
                <span>
                  {p.display_name}
                  {p.role === "host" && <small>Host</small>}
                </span>
                <Icon name="mic" off={p.is_muted} size={16} />
                <Icon name="video" off={p.is_video_off} size={16} />
              </div>
            ))}
            <button
              className="primary"
              onClick={() => copyText(meeting.invite_link, notify)}
            >
              Copy invite link
            </button>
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
        <Tool icon="leave" label="Leave" onClick={() => setConfirm(true)} />
      </footer>
      {confirm && (
        <Modal
          title="Leave this meeting?"
          onClose={() => {
            if (!busy) setConfirm(false);
          }}
        >
          <div className="form-buttons">
            <button disabled={busy} onClick={() => setConfirm(false)}>
              Cancel
            </button>
            <button className="danger" disabled={busy} onClick={leave}>
              {busy ? "Please wait…" : "Leave Meeting"}
            </button>
          </div>
        </Modal>
      )}
    </main>
  );
}
