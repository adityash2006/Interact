export interface User {
  id: number;
  name: string;
  email: string | null;
  avatar_url: string | null;
  is_guest: boolean;
  created_at: string;
}
export interface MeetingSettings {
  waiting_room: boolean;
  mute_on_entry: boolean;
  video_on_entry: boolean;
  allow_join_before_host: boolean;
}
export interface ScheduleInput {
  title: string;
  description: string | null;
  start_time: string;
  duration_minutes: number;
  timezone: string;
  passcode: string | null;
  generate_passcode: boolean;
  settings: MeetingSettings;
}
export interface MeetingSummary {
  meeting_code: string;
  host_id: number;
  title: string;
  status: "live" | "ended" | "scheduled";
  invite_link: string;
}
export interface Meeting extends MeetingSummary {
  description: string | null;
  start_time: string;
  duration_minutes: number;
  timezone: string;
  passcode: string | null;
  settings: MeetingSettings & { id: number };
  type: "instant" | "scheduled";
  created_at: string;
  ended_at: string | null;
}
export interface DashboardMeeting extends Meeting {
  participant_count: number;
}
export interface Participant {
  id: number;
  meeting_id: number;
  user_id: number;
  display_name: string;
  role: "host" | "participant";
  status: "waiting" | "admitted" | "denied" | "removed";
  is_muted: boolean;
  is_video_off: boolean;
  joined_at: string;
  admitted_at: string | null;
  left_at: string | null;
}
export type Devices = Pick<Participant, "is_muted" | "is_video_off">;
