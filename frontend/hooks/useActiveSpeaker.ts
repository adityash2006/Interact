"use client";
import { useEffect, useRef, useState } from "react";

export function useActiveSpeaker(streams: Map<number, MediaStream>) {
  const [speaker, setSpeaker] = useState<number | null>(null);
  const context = useRef<AudioContext | null>(null);
  useEffect(() => () => {
    if (context.current) void context.current.close();
    context.current = null;
  }, []);
  useEffect(() => {
    const inputs = [...streams].filter(([, stream]) => stream.getAudioTracks().length);
    if (!inputs.length || !window.AudioContext) return;
    const ctx = context.current ??= new AudioContext();
    const meters = inputs.map(([id, stream]) => {
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 1024;
      source.connect(analyser);
      return { id, source, analyser, samples: new Float32Array(analyser.fftSize) };
    });
    const resume = () => { if (ctx.state === "suspended") void ctx.resume().catch(() => {}); };
    resume();
    window.addEventListener("click", resume);
    const timer = setInterval(() => {
      let loudest = null, highestPower = 0.0002;
      for (const { id, analyser, samples } of meters) {
        analyser.getFloatTimeDomainData(samples);
        const power = samples.reduce((sum, n) => sum + n * n, 0) / samples.length;
        if (power > highestPower) { loudest = id; highestPower = power; }
      }
      setSpeaker(loudest);
    }, 250);
    return () => {
      clearInterval(timer);
      window.removeEventListener("click", resume);
      meters.forEach(({ source, analyser }) => { source.disconnect(); analyser.disconnect(); });
    };
  }, [streams]);
  return speaker !== null && streams.has(speaker) ? speaker : null;
}
