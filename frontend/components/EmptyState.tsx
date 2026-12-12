export default function EmptyState({ recent }: { recent: boolean }) {
  return (
    <div className="empty-meetings">
      <svg aria-hidden="true" width="126" height="116" viewBox="0 0 126 116">
        <ellipse cx="66" cy="99" rx="46" ry="11" fill="#f1f2fc" />
        <path d="m57 90 16-7 35 3-23 9z" fill="#dce0f6" />
        <path d="m72 26-23 74" stroke="#c3c8e9" strokeWidth="3" />
        <path d="m9 36 54-13 39 32z" fill="#c4caec" />
        <path d="m63 23-15 21 54 11z" fill="#e9ebff" />
        <path d="m63 23 14 26 25 6z" fill="#afb6df" />
        <path d="m9 36 93 19q-47 0-93-19" fill="#a1a7ce" />
      </svg>
      <p>{recent ? "No recent meetings." : "No meetings scheduled."}</p>
    </div>
  );
}
