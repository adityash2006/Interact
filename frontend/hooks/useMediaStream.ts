"use client";
import { useEffect, useRef, useState } from "react";
export type Device = "audio" | "video";
export function useMediaStream() {
  const streams = useRef<Partial<Record<Device, MediaStream>>>({}),
    epoch = useRef(0);
  const [video, setVideo] = useState<MediaStream | null>(null),
    [note, setNote] = useState("");
  useEffect(
    () => () => {
      epoch.current++;
      Object.values(streams.current).forEach((s) =>
        s.getTracks().forEach((t) => t.stop()),
      );
      streams.current = {};
    },
    [],
  );
  async function enable(kind: Device, on: boolean) {
    let stream = streams.current[kind];
    const generation = epoch.current;
    try {
      if (on && !stream?.getTracks().some((t) => t.readyState === "live")) {
        stream = await navigator.mediaDevices.getUserMedia({ [kind]: true });
        if (generation !== epoch.current) {
          stream.getTracks().forEach((t) => t.stop());
          return false;
        }
        streams.current[kind] = stream;
        if (kind === "video") setVideo(stream);
      }
      stream?.getTracks().forEach((t) => {
        t.enabled = on;
      });
      return on;
    } catch {
      setNote(
        (kind === "video" ? "Camera" : "Microphone") +
          " unavailable. Check device permissions or continue without it.",
      );
      return false;
    }
  }
  return { video, note, enable };
}
