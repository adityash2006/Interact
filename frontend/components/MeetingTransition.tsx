"use client";

import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";

const TransitionContext = createContext<((label: string) => () => void) | null>(null);

export function useMeetingLoader(label: string | null) {
  const show = useContext(TransitionContext);
  useLayoutEffect(() => {
    if (label && show) return show(label);
  }, [label, show]);
}

export function CheckingMeeting() {
  return <p role="status" className="meeting-check">Checking meeting…</p>;
}

export default function MeetingTransition({ children }: { children: React.ReactNode }) {
  const [label, setLabel] = useState("");
  const [leaving, setLeaving] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const requests = useRef(new Map<symbol, string>());
  const started = useRef<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const show = useCallback((message: string) => {
    const request = Symbol();
    requests.current.set(request, message);
    clearTimeout(timer.current);
    started.current ??= performance.now();
    setLeaving(false);
    setLabel(message);
    return () => {
      requests.current.delete(request);
      const remaining = Array.from(requests.current.values()).at(-1);
      if (remaining) { setLabel(remaining); return; }
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const elapsed = performance.now() - (started.current ?? 0);
      timer.current = setTimeout(() => {
        setLeaving(true);
        timer.current = setTimeout(() => {
          setLabel("");
          started.current = null;
        }, reduced ? 0 : 140);
      }, reduced ? 0 : Math.max(0, 400 - elapsed));
    };
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);
  const visible = Boolean(label);
  useLayoutEffect(() => {
    const el = dialog.current;
    if (!visible || !el) return;
    el.showModal();
    return () => el.close();
  }, [visible]);

  return <TransitionContext.Provider value={show}>
    {children}
    {visible && <dialog ref={dialog} className="meeting-transition" data-leaving={leaving}
      aria-labelledby="meeting-transition-label" onCancel={event => event.preventDefault()}>
      <div className="meeting-transition-content">
        <span className="meeting-spinner" aria-hidden="true" />
        <p id="meeting-transition-label" role="status">{label}</p>
      </div>
    </dialog>}
  </TransitionContext.Provider>;
}
