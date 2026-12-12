"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useInstant } from "@/hooks/useInstant";
import { useWorkplace } from "./UserProvider";
import JoinModal from "./JoinModal";
export default function LandingActions() {
  const router = useRouter(),
    { busy, start } = useInstant(),
    { user } = useWorkplace();
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-6 flex justify-center gap-3 text-sm font-semibold">
      <button
        disabled={busy}
        className="cursor-pointer rounded-xl bg-[#0b5cff] px-5 py-3 text-white transition-colors hover:bg-[#094bd4] disabled:cursor-wait"
        onClick={() => start()}
      >
        {busy ? "Starting…" : "New meeting"}
      </button>
      <button
        className="cursor-pointer rounded-xl bg-[#e7f0ff] px-5 py-3 text-[#020a47] transition-colors hover:bg-[#d4e4ff]"
        onClick={() => (user ? setOpen(true) : router.push("/home"))}
      >
        Join meeting
      </button>
      {open && <JoinModal onClose={() => router.push("/home")} />}
    </div>
  );
}
