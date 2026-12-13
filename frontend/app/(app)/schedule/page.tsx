"use client";
import { ProfileGate } from "@/components/UserProvider";
import { useMeetingLoader } from "@/components/MeetingTransition";
import Link from "next/link";
import { useState } from "react";
import { api, message } from "@/lib/api";
import {
  formatDateTime,
  formatMeetingCode,
  copyText,
  buildInvitationText,
  dayKey,
} from "@/lib/format";
import { utcStart } from "@/lib/timezone";
import type { Meeting, MeetingSettings } from "@/lib/types";
import { useWorkplace } from "@/components/UserProvider";
const options: Record<keyof MeetingSettings, string> = {
  waiting_room: "Waiting Room",
  mute_on_entry: "Mute participants on entry",
  video_on_entry: "Turn on video on entry",
  allow_join_before_host: "Allow participants to join before host",
};
function ScheduleContent() {
  const { notify } = useWorkplace(),
    [initial] = useState(() => new Date(Date.now() + 3600000)),
    [zone, setZone] = useState(
      () => Intl.DateTimeFormat().resolvedOptions().timeZone,
    );
  const [zones] = useState(() =>
    Array.from(
      new Set([zone, "UTC", ...Intl.supportedValuesOf("timeZone")]),
    ).sort(),
  );
  const [requirePass, setRequirePass] = useState(false),
    [generate, setGenerate] = useState(true),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [meeting, setMeeting] = useState<Meeting | null>(null);
  useMeetingLoader(busy ? "Scheduling your meeting" : null);
  if (meeting)
    return (
      <section className="schedule confirmation">
        <h1>Meeting scheduled</h1>
        <h2>{meeting.title}</h2>
        <dl>
          {[
            ["When", formatDateTime(meeting) + " (" + meeting.timezone + ")"],
            ["Meeting ID", formatMeetingCode(meeting.meeting_code)],
            ["Invite link", meeting.invite_link],
            ...(meeting.passcode ? [["Passcode", meeting.passcode]] : []),
          ].map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
        <div className="form-buttons">
          <button
            onClick={() => copyText(buildInvitationText(meeting), notify)}
          >
            Copy invitation
          </button>
          <Link className="primary" href="/home">
            Back to home
          </Link>
        </div>
      </section>
    );
  return (
    <section className="schedule">
      <Link href="/home">‹ &nbsp; Home</Link>
      <h1>Schedule a meeting</h1>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (busy) return;
          const form = new FormData(e.currentTarget);
          const val = (key: string) => String(form.get(key) || "").trim();
          setBusy(true);
          setError("");
          try {
            const title = val("title");
            if (!title) throw new Error("Enter a meeting topic.");
            const start_time = utcStart(val("date"), val("time"), zone);
            if (Date.parse(start_time) <= Date.now())
              throw new Error("Choose a start time in the future.");
            const settings = {
              waiting_room: form.has("waiting_room"),
              mute_on_entry: form.has("mute_on_entry"),
              video_on_entry: form.has("video_on_entry"),
              allow_join_before_host: form.has("allow_join_before_host"),
            };
            if (requirePass && !generate && !val("passcode"))
              throw new Error("Enter a meeting passcode.");
            setMeeting(
              await api.schedule({
                title,
                description: val("description") || null,
                start_time,
                timezone: zone,
                duration_minutes: Number(val("duration")),
                passcode: requirePass && !generate ? val("passcode") : null,
                generate_passcode: requirePass && generate,
                settings,
              }),
            );
          } catch (err) {
            setError(message(err));
          } finally {
            setBusy(false);
          }
        }}
      >
        <label>
          Topic
          <input
            name="title"
            required
            maxLength={200}
            placeholder="Meeting topic"
          />
        </label>
        <label>
          Description
          <textarea
            name="description"
            rows={2}
            placeholder="Add a description"
          />
        </label>
        <div className="schedule-time">
          <label>
            Date
            <input
              name="date"
              type="date"
              required
              defaultValue={dayKey(initial)}
            />
          </label>
          <label>
            Start time
            <input
              name="time"
              type="time"
              required
              defaultValue={initial.toTimeString().slice(0, 5)}
            />
          </label>
          <label>
            Duration
            <select name="duration" defaultValue="45">
              {Array.from({ length: 32 }, (_, i) => (i + 1) * 15).map((n) => (
                <option key={n} value={n}>
                  {n >= 60 ? Math.floor(n / 60) + " h " : ""}
                  {n % 60 ? (n % 60) + " min" : ""}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label>
          Time zone
          <select value={zone} onChange={(e) => setZone(e.target.value)}>
            {zones.map((z) => (
              <option key={z}>{z}</option>
            ))}
          </select>
        </label>
        <fieldset>
          <legend>Security</legend>
          <label>
            <input
              type="checkbox"
              checked={requirePass}
              onChange={(e) => setRequirePass(e.target.checked)}
            />
            Require meeting passcode
          </label>
          {requirePass && (
            <>
              <label>
                <input
                  type="checkbox"
                  checked={generate}
                  onChange={(e) => setGenerate(e.target.checked)}
                />
                Generate passcode
              </label>
              {!generate && (
                <label>
                  Passcode
                  <input required name="passcode" />
                </label>
              )}
            </>
          )}
        </fieldset>
        <fieldset>
          <legend>Meeting options</legend>
          {Object.entries(options).map(([k, label]) => (
            <label key={k}>
              <input
                type="checkbox"
                name={k}
                defaultChecked={
                  k === "video_on_entry" || k === "allow_join_before_host"
                }
              />
              {label}
            </label>
          ))}
        </fieldset>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <div className="form-buttons">
          <Link href="/home">Cancel</Link>
          <button disabled={busy} className="primary">
            {busy ? "Scheduling…" : "Schedule"}
          </button>
        </div>
      </form>
    </section>
  );
}

export default function Schedule() {
  return <ProfileGate><ScheduleContent /></ProfileGate>;
}
