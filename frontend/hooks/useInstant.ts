"use client";
import { useState, useRef } from "react";
import { useMeetingLoader } from "@/components/MeetingTransition";
import { useRouter } from "next/navigation";
import { api, message } from "@/lib/api";
import { useWorkplace } from "@/components/UserProvider";
export function useInstant() {
  const { notify, user } = useWorkplace(),
    router = useRouter(),
    lock = useRef(false);
  const [busy, setBusy] = useState(false);
  useMeetingLoader(busy ? "Creating your meeting" : null);
  async function start(video?: boolean) {
    if (lock.current) return;
    if (!user) {
      notify("Your profile is unavailable. Open the dashboard to reconnect.");
      return;
    }
    lock.current = true;
    setBusy(true);
    try {
      const meeting = await api.instant();
      router.push(
        "/meeting/" +
          meeting.meeting_code +
          (video === undefined ? "" : "?video=" + Number(video)),
      );
    } catch (e) {
      notify(message(e));
      lock.current = false;
      setBusy(false);
    }
  }
  return { start, busy };
}
