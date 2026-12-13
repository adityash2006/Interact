"use client";

import { useState } from "react";
import Icon from "@/components/Icon";

const audiences = [
  { label: "Enterprise", description: "Meet face to face with colleagues across teams and locations, right in your browser." },
  { label: "Small Business", description: "Meet with clients and teammates using a link they can open right in their browser." },
];

export default function MeetingAudience() {
  const [selected, setSelected] = useState(0);
  return (
    <>
      <div className="landing-product">
        <span className="landing-audience-label"><Icon name="video" size={18} /> Meetings for</span>
        <div className="landing-audience-options" data-selected={selected} role="group" aria-label="Meeting audience">
          {audiences.map(({ label }, index) => (
            <button key={label} type="button" aria-pressed={selected === index} onClick={() => setSelected(index)}>
              {label}
            </button>
          ))}
        </div>
      </div>
      <h1>Bring great conversations to life</h1>
      <p className="hero-description" aria-live="polite">{audiences[selected].description}</p>
    </>
  );
}
