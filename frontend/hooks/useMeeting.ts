"use client";
import { useEffect, useState } from "react";
import { message, validateMeeting } from "@/lib/api";
import type { Meeting } from "@/lib/types";
export function useMeeting(code: string) {
  const [meeting, setMeeting] = useState<Meeting | null>(null),
    [error, setError] = useState(""),
    [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    validateMeeting(code)
      .then((m) => {
        if (active) setMeeting(m);
      })
      .catch((e) => {
        if (active) setError(message(e));
      });
    return () => {
      active = false;
    };
  }, [code, attempt]);
  return {
    meeting,
    error,
    retry: () => {
      setError("");
      setAttempt((v) => v + 1);
    },
  };
}
