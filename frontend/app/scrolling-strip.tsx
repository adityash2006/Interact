const items = ["TEAMS", "creators", "EDUCATION", "startups", "COMMUNITIES", "EVERYONE"];

export default function ScrollingStrip() {
  return (
    <section className="marquee-section flex min-h-[180px] items-center overflow-hidden border-y border-slate-100 py-12 sm:py-14" aria-label="Made for teams, creators, education, startups, communities, and everyone" tabIndex={0}>
      <div className="overflow-hidden" aria-hidden="true">
        <div className="marquee-track">
          {[0, 1].map((copy) => (
            <div key={copy} className="marquee-group">
              {items.map((item, index) => <span key={item} className={`marquee-item marquee-item-${index}`}>{item}</span>)}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
