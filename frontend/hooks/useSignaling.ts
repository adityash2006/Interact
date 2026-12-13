"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { signalingUrl, type Incoming, type Outgoing } from "@/lib/webrtc";

type Listener = (message: Incoming | null) => void;

export function useSignaling(code: string, id: number) {
  const [status, setStatus] = useState<"connecting" | "open" | "closed">("connecting");
  const [closeCode, setCloseCode] = useState(0);
  const listeners = useRef(new Set<Listener>());
  const socket = useRef<WebSocket | null>(null);
  const stop = useRef<() => void>(() => {});
  const send = useCallback((message: Outgoing) => {
    if (socket.current?.readyState === WebSocket.OPEN) socket.current.send(JSON.stringify(message));
  }, []);
  const onMessage = useCallback((fn: Listener) => {
    listeners.current.add(fn);
    return () => { listeners.current.delete(fn); };
  }, []);
  const close = useCallback(() => stop.current(), []);

  useEffect(() => {
    let stopped = false, attempts = 0;
    let ping: ReturnType<typeof setInterval>;
    let timer: ReturnType<typeof setTimeout>;
    function connect() {
      if (stopped) return;
      setStatus("connecting");
      const ws = new WebSocket(signalingUrl(code, id));
      socket.current = ws;
      ws.onopen = () => {
        setStatus("open");
        ping = setInterval(() => send({ type: "ping" }), 25000);
      };
      ws.onmessage = ({ data }) => {
        const msg: Incoming = JSON.parse(data);
        if (msg.type === "pong") attempts = 0;
        listeners.current.forEach(fn => fn(msg));
      };
      ws.onclose = ({ code }) => {
        clearInterval(ping);
        socket.current = null;
        setStatus("closed");
        setCloseCode(code);
        listeners.current.forEach(fn => fn(null));
        if (!stopped && ![4404, 4409, 4410].includes(code) && attempts < 5) {
          timer = setTimeout(connect, 500 * 2 ** attempts++);
        }
      };
    }
    timer = setTimeout(connect, 0);
    stop.current = () => {
      stopped = true;
      clearTimeout(timer);
      clearInterval(ping);
      const ws = socket.current;
      if (ws) {
        ws.onclose = ws.onopen = ws.onmessage = null;
        ws.close();
        socket.current = null;
      }
    };
    return stop.current;
  }, [code, id, send]);
  return { status, closeCode, send, onMessage, close };
}
