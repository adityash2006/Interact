"use client";
import { ProfileGate } from "@/components/UserProvider";
import { useState } from "react";
import Link from "next/link";
import Icon, { type IconName } from "@/components/Icon";
import { useNow } from "@/hooks/useNow";
import { useInstant } from "@/hooks/useInstant";
import { useWorkplace } from "@/components/UserProvider";
import MeetingsPanel from "@/components/MeetingsPanel";
import JoinModal from "@/components/JoinModal";
function DashboardContent() {
  const now = useNow(),
    { start, busy } = useInstant(),
    { comingSoon } = useWorkplace();
  const [join, setJoin] = useState(false),
    [menu, setMenu] = useState(false);
  return (
    <div className="dashboard">
      <div className="clock">
        {now.toLocaleTimeString("en-US", {
          hour: "numeric",
          minute: "2-digit",
        })}
      </div>
      <p className="clock-date">
        {now.toLocaleDateString("en-US", {
          weekday: "long",
          month: "long",
          day: "numeric",
        })}
      </p>
      <div className="action-row">
        <div>
          <button
            className="action-icon orange"
            disabled={busy}
            aria-label="Start new meeting"
            onClick={() => start()}
          >
            <Icon name="video" size={34} />
          </button>
          <button
            className="action-label"
            aria-expanded={menu}
            onClick={() => setMenu(!menu)}
          >
            {busy ? "Starting…" : "New meeting"} <Icon name="down" size={14} />
          </button>
          {menu && (
            <div className="wp-menu">
              {[true, false].map((v) => (
                <button
                  key={String(v)}
                  onClick={() => {
                    setMenu(false);
                    start(v);
                  }}
                >
                  Start with video {v ? "on" : "off"}
                </button>
              ))}
              <button
                onClick={() => {
                  setMenu(false);
                  comingSoon();
                }}
              >
                Use my Personal Meeting ID
              </button>
            </div>
          )}
        </div>
        <button onClick={() => setJoin(true)}>
          <span className="action-icon">
            <span className="plus-icon">
              <Icon name="plus" size={25} />
            </span>
          </span>
          Join
        </button>
        <Link href="/schedule">
          <span className="action-icon">
            <span className="calendar-icon">{now.getDate()}</span>
          </span>
          Schedule
        </Link>
      </div>
      <div className="quick-links">
        {["Recordings", "Summaries", "My Notes"].map((label, i) => (
          <button key={label} onClick={comingSoon}>
            <span>
              <Icon
                name={["record", "summary", "notes"][i] as IconName}
                size={18}
              />
            </span>
            {label}
          </button>
        ))}
      </div>
      <MeetingsPanel />
      {join && <JoinModal onClose={() => setJoin(false)} />}
    </div>
  );
}

export default function Dashboard() {
  return <ProfileGate><DashboardContent /></ProfileGate>;
}
