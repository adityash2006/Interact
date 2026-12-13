"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import Icon from "@/components/Icon";
import LandingMeetMenu from "@/components/LandingMeetMenu";

const links = [
  ["Meetings", "#meetings"],
  ["Features", "#features"],
  ["Scheduling", "#workflow"],
  ["Pricing", "#pricing"],
  ["FAQ", "#faq"],
];

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const menu = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 4);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  useEffect(() => {
    function closeOutside(event: PointerEvent) {
      const element = menu.current;
      if (element?.open && event.target instanceof Node && !element.contains(event.target)) {
        element.open = false;
      }
    }
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, []);
  return (
    <header className={"landing-navbar" + (scrolled ? " is-scrolled" : "")}>
      <div className="landing-nav-row">
        <a className="landing-wordmark" href="#top" aria-label="Interact home">Interact</a>
        <nav className="landing-desktop-links" aria-label="Main navigation">
          {links.filter(([, href]) => href !== "#faq").map(([label, href]) => (
            <a key={href} href={href}>
              {href === "#meetings" && <span className="landing-nav-camera"><Icon name="video" size={16} /></span>}
              {label}
            </a>
          ))}
        </nav>
        <LandingMeetMenu />
        <a className="landing-support-link" href="#faq">FAQ</a>
        <Link className="landing-dashboard-link" href="/home">Dashboard</Link>
        <details ref={menu} className="landing-nav-menu" onKeyDown={event => {
          if (event.key === "Escape" && menu.current) {
            menu.current.open = false;
            menu.current.querySelector("summary")?.focus();
          }
        }}>
          <summary aria-label="Navigation menu"><span className="landing-menu-dots" aria-hidden="true" /></summary>
          <nav aria-label="More navigation">
            {links.map(([label, href]) => (
              <Link key={href} href={href === "#meetings" ? "/home" : href} onClick={() => { if (menu.current) menu.current.open = false; }}>{label}</Link>
            ))}
          </nav>
        </details>
      </div>
    </header>
  );
}
