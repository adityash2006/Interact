import { useEffect, useRef } from "react";
import Icon from "./Icon";
export function Preview({
  stream,
  name,
  off,
  color = 0,
}: {
  stream: MediaStream | null;
  name: string;
  off: boolean;
  color?: number;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (el) {
      el.srcObject = stream;
      return () => {
        el.srcObject = null;
      };
    }
  }, [stream, off]);
  const initials =
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0])
      .join("")
      .toUpperCase() || "G";
  return !off && stream ? (
    <video ref={ref} muted autoPlay playsInline className="local-video" />
  ) : (
    <span
      className="tile-avatar"
      style={{
        background: ["#f25320", "#575bc4", "#087e86", "#995294"][color % 4],
      }}
    >
      {initials}
    </span>
  );
}
export default function ParticipantTile({
  name,
  muted,
  off,
  stream,
  color,
}: {
  name: string;
  muted: boolean;
  off: boolean;
  stream: MediaStream | null;
  color: number;
}) {
  return (
    <div className="participant-tile">
      <Preview name={name} off={off} stream={stream} color={color} />
      <span className="tile-caption">
        {muted && <Icon name="mic" off size={16} />} {name}
      </span>
    </div>
  );
}
