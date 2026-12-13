"use client";
import { ProfileGate } from "@/components/UserProvider";
import { useParams, useRouter } from "next/navigation";
import JoinModal from "@/components/JoinModal";
import MeetingStatus from "@/components/MeetingStatus";
import { useMeeting } from "@/hooks/useMeeting";
function InviteContent() {
  const { code } = useParams<{ code: string }>(),
    router = useRouter();
  const { meeting, error, retry } = useMeeting(code);
  return meeting ? (
    <JoinModal
      initialCode={meeting.meeting_code}
      onClose={() => router.push("/home")}
    />
  ) : (
    <MeetingStatus error={error} retry={retry} />
  );
}

export default function Invite() {
  return <ProfileGate meeting><InviteContent /></ProfileGate>;
}
