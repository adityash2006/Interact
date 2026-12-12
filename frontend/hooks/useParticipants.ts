"use client";
import { useEffect, useState } from "react";
import { api, message } from "@/lib/api";
import type { Participant } from "@/lib/types";
export function useParticipants(code: string) {
  const [people, setPeople] = useState<Participant[] | null>(null),
    [error, setError] = useState("");
  useEffect(() => {
    let active = true,
      timer: ReturnType<typeof setTimeout>;
    async function poll() {
      try {
        const result = await api.participants(code);
        if (active) {
          setPeople(result);
          setError("");
        }
      } catch (e) {
        if (active) setError(message(e));
      } finally {
        if (active) timer = setTimeout(poll, 3000);
      }
    }
    void poll();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [code]);
  return { people, error };
}
