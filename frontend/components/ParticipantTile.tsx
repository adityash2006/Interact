import { useEffect, useRef, useState } from "react";
import Icon from "./Icon";
export function ParticipantAvatar({ name, color }: { name: string; color: number }) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join("").toUpperCase() || "G";
  const colors = ["#ad4f30", "#5c57a8", "#19746c", "#8a507c"];
  return <span aria-hidden="true" className="tile-avatar" style={{ backgroundColor: colors[color % colors.length] }}>{initials}</span>;
}

export function Preview({
  stream,
  name,
  off,
  color = 0,
  local = true,
}: {
  stream: MediaStream | null;
  name: string;
  off: boolean;
  color?: number;
  local?: boolean;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const [blocked, setBlocked] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (el && stream) {
      let active = true;
      el.srcObject = stream;
      void el.play().then(() => { if (active) setBlocked(false); }).catch(() => {
        if (active && !local) setBlocked(true);
      });
      return () => {
        active = false;
        el.srcObject = null;
      };
    }
  }, [stream, local]);
  const visible = !off && stream?.getVideoTracks().some(t => t.readyState === "live");
  return <>
    <video ref={ref} muted={local} autoPlay playsInline hidden={!visible}
      className={local ? "local-video" : "remote-video"} />
    {stream && blocked && !local && <button className="audio-prompt" onClick={() => {
      void ref.current?.play().then(() => setBlocked(false)).catch(() => setBlocked(true));
    }}>Click to enable audio</button>}
    {!visible && (
    <ParticipantAvatar name={name} color={color} />)}
  </>;
}
export default function ParticipantTile({
  name,
  muted,
  off,
  stream,
  color,
  local,
  active,
  connection,
}: {
  name: string;
  muted: boolean;
  off: boolean;
  stream: MediaStream | null;
  color: number;
  local: boolean;
  active: boolean;
  connection?: RTCPeerConnectionState;
}) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (connection !== "connecting") return;
    const timer = setTimeout(() => setSlow(true), 8000);
    return () => { clearTimeout(timer); setSlow(false); };
  }, [connection]);
  const issue = connection === "failed" || (connection === "connecting" && slow);
  return (
    <div className={"participant-tile" + (active ? " active-speaker" : "")}>
      {issue && <span className="tile-issue" title="Connection issue" aria-label="Connection issue">⚠</span>}
      <Preview name={name} off={off} stream={stream} color={color} local={local} />
      {!local && !stream && <small className="tile-connecting">Connecting...</small>}
      <span className="tile-caption">
        {muted && <Icon name="mic" off size={16} />} {name}
      </span>
    </div>
  );
}
