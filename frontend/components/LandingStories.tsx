import Image from "next/image";

const stories = [
  { title: "From invitation to conversation", body: "Plan a meeting, copy the invitation, and share it with your guests. When the conversation starts, everyone can see who’s in the room.", photo: "streamline-meetings.webp/Zz1lOWMzNTFlY2Q2NWExMWYwYWYyNjM2MjY0ZTIwNWQxZA==", alt: "A colleague on a sofa joining a video meeting from a laptop" },
  { title: "Keep your team in sync", body: "Use a quick video call to work through an open question. The active speaker highlight makes it easy to follow the conversation.", photo: "reduce-silos-increase-productivity.webp/Zz1lOWI0YmNlYWQ2NWExMWYwOGUzZWYyNzgwY2YzOGE0YQ==", alt: "A phone beside a laptop displaying a team video call" },
  { title: "Bring hybrid teams together", body: "One meeting link brings colleagues in the office and at home into the same room. Guests can preview their devices or join just to listen.", photo: "collaborate-across-hybrid-teams.webp/Zz1lOWNjMzNhMmQ2NWExMWYwYmY5MmQ2ZDRiYWM0ZGM0Zg==", alt: "A person checking a collaboration app on a phone" },
];

export default function LandingStories() {
  return (
    <div className="landing-width">
      <section className="review-strip" aria-labelledby="review-title">
        <h2 id="review-title"><a href="https://www.zoom.com/en/products/virtual-meetings/">Zoom Workplace review scores ↗</a></h2>
        <div>{[
          ["4.5/5", "7k", "Gartner Peer Insights"],
          ["4.6/5", "63.9k", "G2"],
          ["8.6/10", "6k", "TrustRadius"],
        ].map(([score, count, publisher]) => (
          <article key={publisher}>
            <strong>{score}</strong><span aria-hidden="true">★★★★☆</span>
            <small>From {count} reviews</small><b>{publisher}</b>
          </article>
        ))}</div>
      </section>
      <section className="meeting-stories" aria-label="Ways to use meetings">
        {stories.map(story => (
          <article key={story.title}>
            <Image unoptimized src={"https://media.zoom.com/images/assets/" + story.photo} alt={story.alt} width={640} height={480} />
            <div><h2>{story.title}</h2><p>{story.body}</p></div>
          </article>
        ))}
      </section>
    </div>
  );
}
