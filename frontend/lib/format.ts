import type { Meeting } from "./types";
export const formatMeetingCode = (code: string) =>
  code.replace(/^(\d{3})(\d{3})(\d{4})$/, "$1 $2 $3");
export const formatDateTime = (meeting: Meeting) =>
  new Date(meeting.start_time).toLocaleString("en-US", {
    dateStyle: "full",
    timeStyle: "short",
    timeZone: meeting.timezone,
  });
export const buildInvitationText = (m: Meeting) =>
  [
    m.title,
    "Time: " + formatDateTime(m) + " (" + m.timezone + ")",
    "",
    "Join Zoom Meeting",
    m.invite_link,
    "",
    "Meeting ID: " + formatMeetingCode(m.meeting_code),
    m.passcode && "Passcode: " + m.passcode,
  ]
    .filter((x) => x !== null)
    .join("\n");
export async function copyText(value: string, notify: (s: string) => void) {
  try {
    await navigator.clipboard.writeText(value);
    notify("Copied to clipboard");
  } catch {
    notify(
      "Clipboard access failed. Please allow clipboard access and try again.",
    );
  }
}
export const dayKey = (d: Date, timeZone?: string) =>
  d.toLocaleDateString("sv-SE", { timeZone });
export function shiftDay(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}
