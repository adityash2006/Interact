"use client";
import { ProfileGate } from "@/components/UserProvider";
import { useParams } from "next/navigation";
import { useMeeting } from "@/hooks/useMeeting";
import MeetingStatus from "@/components/MeetingStatus";
import MeetingSession from "@/components/MeetingSession";
function MeetingPageContent() {
  const { code } = useParams<{ code: string }>(),
    { meeting, error, retry } = useMeeting(code);
  return meeting ? (
    <MeetingSession key={meeting.meeting_code} meeting={meeting} />
  ) : (
    <MeetingStatus error={error} retry={retry} />
  );
}

export default function MeetingPage() {
  return <ProfileGate meeting><MeetingPageContent /></ProfileGate>;
}
