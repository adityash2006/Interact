"use client";
import { useParams } from "next/navigation";
import { useMeeting } from "@/hooks/useMeeting";
import MeetingStatus from "@/components/MeetingStatus";
import MeetingSession from "@/components/MeetingSession";
export default function MeetingPage() {
  const { code } = useParams<{ code: string }>(),
    { meeting, error, retry } = useMeeting(code);
  return meeting ? (
    <MeetingSession key={meeting.meeting_code} meeting={meeting} />
  ) : (
    <MeetingStatus error={error} retry={retry} />
  );
}
