const paths = {
  link: "m10 14 4-4 M8 16l-1 1a3.5 3.5 0 0 1-5-5l4-4a3.5 3.5 0 0 1 5 0 M16 8l1-1a3.5 3.5 0 0 1 5 5l-4 4a3.5 3.5 0 0 1-5 0",
  home: "m3 10 9-7 9 7v10H3z M9 20v-7h6v7",
  chat: "M3 4h18v13H9l-5 4v-4H3z",
  calendar: "M3 6h18v15H3z M3 10h18 M7 3v5 M17 3v5",
  contacts:
    "M3 4h18v16H3z M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0 M6 19c1-5 11-5 12 0",
  more: "M4 12h.1 M12 12h.1 M20 12h.1",
  settings:
    "m9 3 6 0 1 3 3 1 2 4-2 3v3l-4 3-3-1-3 1-4-3v-3l-2-3 2-4 3-1z M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
  video: "M2 6h13v12H2z m13 4 7-4v12l-7-4",
  plus: "M12 5v14 M5 12h14",
  down: "m6 9 6 6 6-6",
  left: "m15 5-7 7 7 7",
  right: "m9 5 7 7-7 7",
  history: "M21 12a9 9 0 1 1-3-7 M12 7v5l4 2",
  search: "M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0 m-2 6 6 6",
  bell: "M4 17h16l-2-3V9a6 6 0 0 0-12 0v5z M10 20h4",
  record:
    "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
  summary: "M5 2h9l5 5v15H5z M14 2v6h5 M8 13h8 M8 17h5",
  notes: "m4 16 12-12 4 4L8 20l-5 1z M13 7l4 4",
  info: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M12 11v6 M12 7v.1",
  mic: "M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0z M5 11a7 7 0 0 0 14 0 M12 18v4 M8 22h8",
  people:
    "M12 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M1 21v-3c0-6 14-6 14 0v3z M16 4a4 4 0 0 1 0 8 M18 15q5 0 5 6",
  shield: "m12 2 8 4v6q0 6-8 10-8-4-8-10V6z",
  share: "M3 5h18v15H3z M12 17V8 m-4 4 4-4 4 4",
  heart: "M12 21 3 12C-2 4 7 0 12 7c5-7 14-3 9 5z",
  grid: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  leave: "m7 3 10 0 6 9-6 9H7l-6-9z M9 9l6 6 M15 9l-6 6",
};
export type IconName = keyof typeof paths;
export default function Icon({
  name,
  size = 20,
  off = false,
  filled = false,
}: {
  name: IconName;
  size?: number;
  off?: boolean;
  filled?: boolean;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={name === "more" ? 3.5 : 1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} fill={name === "shield" && filled ? "currentColor" : "none"} />
      {name === "shield" && <path d="m8 12 3 3 5-6" stroke={filled ? "#000" : "currentColor"} />}
      {off && <path d="M2 22 22 2" stroke="#ff4963" strokeWidth="2.5" />}
    </svg>
  );
}
