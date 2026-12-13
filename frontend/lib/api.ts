import type {
  User,
  Meeting,
  ScheduleInput,
  DashboardMeeting,
  Participant,
  Devices,
  MeetingSummary,
} from "./types";
export const API =
  (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000").replace(
    /\/$/,
    "",
  ) + "/api";
export const userKey = "interact-user-id";
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export function message(error: unknown) {
  return error instanceof Error
    ? error.message
    : "Something went wrong. Please try again.";
}
async function request<T>(
  path: string,
  method = "GET",
  body?: unknown,
  identify = true,
): Promise<T> {
  const headers: Record<string, string> = {};
  const id = identify && localStorage.getItem(userKey);
  if (id) headers["X-User-Id"] = id;
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const response = await fetch(API + path, {
    method,
    headers,
    body: JSON.stringify(body),
    cache: "no-store",
  }).catch(() => {
    throw new ApiError(
      0,
      "Could not reach the meeting server. Please try again.",
    );
  });
  if (!response.ok) {
    const { detail } = await response.json().catch(() => ({}));
    throw new ApiError(
      response.status,
      typeof detail === "string"
        ? detail
        : Array.isArray(detail)
          ? detail.map((e) => e.msg).join(". ")
          : response.statusText,
    );
  }
  return response.status === 204 ? (undefined as T) : await response.json();
}
const meetingPath = (code: string) =>
  "/meetings/" + encodeURIComponent(code.trim());
export const api = {
  me: () => request<User>("/me"),
  rename: (name: string) => request<User>("/me", "PATCH", { name }),
  instant: () => request<Meeting>("/meetings/instant", "POST", {}),
  schedule: (data: ScheduleInput) =>
    request<Meeting>("/meetings/schedule", "POST", data),
  upcoming: () => request<DashboardMeeting[]>("/meetings/upcoming"),
  recent: () => request<DashboardMeeting[]>("/meetings/recent"),
  meeting: (code: string) => request<Meeting>(meetingPath(code)),
  cancel: (code: string) => request<void>(meetingPath(code), "DELETE"),
  end: (code: string) => request<Meeting>(meetingPath(code) + "/end", "POST"),
  join: (code: string, display_name: string) =>
    request<{ participant: Participant; meeting: MeetingSummary }>(
      meetingPath(code) + "/join",
      "POST",
      { display_name },
    ),
  participants: (code: string) =>
    request<Participant[]>(meetingPath(code) + "/participants"),
  participant: (id: number) => request<Participant>("/participants/" + id),
  devices: (id: number, data: Partial<Devices>) =>
    request<Participant>("/participants/" + id, "PATCH", data),
  muteParticipant: (id: number) =>
    request<Participant>("/participants/" + id + "/mute", "POST"),
  leave: (id: number) =>
    request<void>("/participants/" + id + "/leave", "POST", undefined, false),
};
export async function validateMeeting(code: string) {
  try {
    const meeting = await api.meeting(code);
    if (meeting.status === "ended")
      throw new ApiError(410, "This meeting has ended.");
    return meeting;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404)
      throw new ApiError(
        404,
        "Invalid meeting ID. Please check and try again.",
      );
    throw error;
  }
}
