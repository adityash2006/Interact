"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Icon from "./Icon";
import EmptyState from "./EmptyState";
import Modal from "./Modal";
import { api, message } from "@/lib/api";
import {
  dayKey,
  shiftDay,
  formatMeetingCode,
  copyText,
  buildInvitationText,
} from "@/lib/format";
import type { DashboardMeeting } from "@/lib/types";
import { useWorkplace } from "./UserProvider";
import { useSearch } from "./AppShell";
function heading(key: string, today: Date) {
  if (key === dayKey(today)) return "Today";
  if (key === dayKey(shiftDay(today, 1))) return "Tomorrow";
  return new Date(key + "T12:00").toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
function MeetingRow({
  m,
  recent,
  cancel,
}: {
  m: DashboardMeeting;
  recent: boolean;
  cancel: () => void;
}) {
  const { user, notify } = useWorkplace();
  const host = m.host_id === user?.id;
  const start = new Date(m.start_time);
  const time = (date: Date) =>
    date.toLocaleTimeString("en-US", {
      timeZone: m.timezone,
      hour: "numeric",
      minute: "2-digit",
    });
  return (
    <article className="meeting-row">
      <div className="row-time">
        {recent
          ? start.toLocaleDateString("en-US", { timeZone: m.timezone })
          : time(start) +
            " – " +
            time(new Date(+start + m.duration_minutes * 60000))}
        <small>{m.timezone}</small>
      </div>
      <div>
        <h3>
          {m.title} {m.status === "live" && <em>Live</em>}
        </h3>
        <small>Meeting ID &nbsp; {formatMeetingCode(m.meeting_code)}</small>
        {recent && (
          <small>
            {m.duration_minutes} min · {m.participant_count} participants
          </small>
        )}
        <div className="row-buttons">
          {m.status !== "ended" && (
            <Link className="primary" href={"/meeting/" + m.meeting_code}>
              {recent
                ? host
                  ? "Start again"
                  : "Rejoin"
                : host
                  ? "Start"
                  : "Join"}
            </Link>
          )}
          {!recent && (
            <button onClick={() => copyText(buildInvitationText(m), notify)}>
              Copy invitation
            </button>
          )}
          {!recent && host && m.status === "scheduled" && (
            <button onClick={cancel}>Cancel</button>
          )}
        </div>
      </div>
    </article>
  );
}
export default function MeetingsPanel() {
  const { comingSoon, notify } = useWorkplace(),
    query = useSearch().trim().toLowerCase();
  const [banner, showBanner] = useState(true),
    [recent, setRecent] = useState(false),
    [day, setDay] = useState(() => new Date()),
    [filtered, filter] = useState(false),
    [picker, setPicker] = useState(false);
  const [version, reload] = useState(0),
    [data, setData] = useState<[DashboardMeeting[], DashboardMeeting[]] | null>(
      null,
    ),
    [error, setError] = useState(""),
    [target, setTarget] = useState<DashboardMeeting | null>(null),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    Promise.all([api.upcoming(), api.recent()])
      .then((result) => {
        if (active) {
          setData(result);
          setError("");
        }
      })
      .catch((e) => {
        if (active) setError(message(e));
      });
    return () => {
      active = false;
    };
  }, [version]);
  const refresh = () => {
    setData(null);
    setError("");
    reload((v) => v + 1);
  };
  const rows = (data?.[recent ? 1 : 0] || []).filter(
    (m) =>
      (m.title.toLowerCase().includes(query) ||
        m.meeting_code.includes(query.replace(/[\s-]/g, ""))) &&
      (recent ||
        !filtered ||
        dayKey(new Date(m.start_time), m.timezone) === dayKey(day)),
  );
  const groups = new Map<string, DashboardMeeting[]>();
  for (const m of rows) {
    const key = recent ? "" : dayKey(new Date(m.start_time), m.timezone);
    groups.set(key, [...(groups.get(key) || []), m]);
  }
  const select = (date: Date) => {
    setDay(date);
    filter(true);
    setPicker(false);
    setRecent(false);
  };
  return (
    <section className="meetings-panel" aria-label="Meetings">
      
      <div className="date-title">
        <button onClick={() => setPicker(!picker)}>
          {dayKey(day) === dayKey(new Date()) ? "Today, " : ""}
          {day.toLocaleDateString("en-US", { month: "short", day: "numeric" })}
          <Icon name="down" size={15} />
        </button>
        {picker && (
          <input
            type="date"
            aria-label="Select date"
            value={dayKey(day)}
            onChange={(e) => {
              if (e.target.value) select(new Date(e.target.value + "T12:00"));
            }}
          />
        )}
      </div>
      <div className="day-toolbar">
        <button onClick={() => select(new Date())}>
          <Icon name="calendar" size={14} /> Today
        </button>
        {(["left", "right"] as const).map((n, i) => (
          <button
            aria-label={i ? "Next day" : "Previous day"}
            key={n}
            onClick={() => select(shiftDay(day, i ? 1 : -1))}
          >
            <Icon name={n} size={16} />
          </button>
        ))}
        <button aria-label="More calendar options" onClick={comingSoon}>
          <Icon name="more" />
        </button>
      </div>
      <div className="meeting-tabs">
        {["Upcoming", "Recent"].map((label, i) => (
          <button
            key={label}
            aria-pressed={recent === !!i}
            onClick={() => setRecent(!!i)}
          >
            {label}
          </button>
        ))}
        {filtered && !recent && (
          <button className="filter-chip" onClick={() => filter(false)}>
            Show all upcoming ×
          </button>
        )}
      </div>
      {error ? (
        <div className="panel-status" role="alert">
          {error}
          <button onClick={refresh}>Retry</button>
        </div>
      ) : !data ? (
        <div className="skeleton" aria-label="Loading meetings" />
      ) : rows.length === 0 ? (
        <EmptyState recent={recent} />
      ) : (
        Array.from(groups).map(([key, items]) => (
          <section key={key}>
            {key && <h3 className="day-heading">{heading(key, new Date())}</h3>}
            {items.map((m) => (
              <MeetingRow
                key={m.meeting_code}
                m={m}
                recent={recent}
                cancel={() => setTarget(m)}
              />
            ))}
          </section>
        ))
      )}
      {target && (
        <Modal
          title="Cancel scheduled meeting?"
          onClose={() => {
            if (!busy) setTarget(null);
          }}
        >
          <p>{target.title}</p>
          <div className="form-buttons">
            <button disabled={busy} onClick={() => setTarget(null)}>
              Keep meeting
            </button>
            <button
              disabled={busy}
              className="danger"
              onClick={async () => {
                setBusy(true);
                try {
                  await api.cancel(target.meeting_code);
                  setTarget(null);
                  refresh();
                  notify("Meeting cancelled");
                } catch (e) {
                  notify(message(e));
                } finally {
                  setBusy(false);
                }
              }}
            >
              {busy ? "Cancelling…" : "Cancel meeting"}
            </button>
          </div>
        </Modal>
      )}
    </section>
  );
}
