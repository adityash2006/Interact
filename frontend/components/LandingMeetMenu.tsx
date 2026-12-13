"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { useInstant } from "@/hooks/useInstant";
import Icon from "./Icon";
import JoinModal from "./JoinModal";

export default function LandingMeetMenu() {
  const { busy, start } = useInstant();
  const [joining, setJoining] = useState(false);
  const menu = useRef<HTMLDetailsElement>(null);
  const trigger = useRef<HTMLElement>(null);

  function closeMenu() {
    if (menu.current) menu.current.open = false;
    trigger.current?.focus();
  }

  return (
    <>
      <details ref={menu} className="landing-meet-menu"
        onBlur={event => {
          if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
        }}
        onKeyDown={event => {
          if (event.key === "Escape" && event.currentTarget.open) closeMenu();
        }}>
        <summary ref={trigger}>Meet <Icon name="down" size={14} /></summary>
        <nav aria-label="Meeting actions">
          <button type="button" onClick={() => { closeMenu(); setJoining(true); }}>Join a meeting</button>
          <button type="button" disabled={busy} onClick={() => { closeMenu(); void start(); }}>New meeting</button>
          <Link href="/schedule" onClick={closeMenu}>Schedule a meeting</Link>
        </nav>
      </details>
      {joining && <JoinModal onClose={() => setJoining(false)} />}
    </>
  );
}
