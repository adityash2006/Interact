import Image from "next/image";
import Link from "next/link";
import heroImage from "@/public/heroimage.png";
import agendaImage from "@/public/meeting-agenda.webp";
import Icon, { type IconName } from "@/components/Icon";
import { plans, rupees } from "@/lib/landing-plans";
import LandingPlans from "@/components/LandingPlans";
import LandingStories from "@/components/LandingStories";
import Navbar from "./navbar";
import MeetingAudience from "./meeting-audience";
import ScrollingStrip from "./scrolling-strip";

const features: { title: string; description: string; icon: IconName }[] = [
  { title: "An invite anyone can use", description: "Share a meeting link. Guests enter their name and join from their browser.", icon: "link" },
  { title: "A preview before you join", description: "Check your framing, mute your microphone, or leave your camera off before you enter the room.", icon: "video" },
  { title: "See who has the floor", description: "A highlight follows the speaker. Open the participant list to see who’s here and who’s muted.", icon: "people" },
];

const questions = [
  ["How do I join a meeting?", "Open your invite link, or select Join meeting and enter the meeting ID. Choose your display name, check your audio and video, then select Join."],
  ["How many people can join a call?", "Up to six participants can connect to a live audio and video call, including the host."],
  ["Can I join without a camera or microphone?", "Yes. Choose Continue without microphone and camera in the preview. You can still see and hear others, and you can turn on your own devices later."],
  ["Where can I find my scheduled meetings?", "Open your dashboard and select Upcoming. Each meeting has an invitation you can copy and share."],
];

export default function Home() {
  return (
    <main id="top">
      <Navbar />
      <section id="meetings" className="landing-hero mb-10">
        <MeetingAudience />
        <nav className="hero-plans" aria-label="Pricing preview">
          {plans.map(plan => (
            <a key={plan.name} href={`#pricing-${plan.name.toLowerCase()}`}>
              <span><strong>{plan.name}</strong><small>{plan.seats}</small></span>
              <span className="hero-plan-price">
                {plan.monthly ? rupees.format(plan.monthly) : "Free"}
                {plan.monthly > 0 && <small>per user / month</small>}
              </span>
              <span className="hero-plan-arrow" aria-hidden="true">→</span>
            </a>
          ))}
        </nav>
        <div className="hero-preview">
          <Image src={heroImage} alt="A group video conversation with two speakers in focus" sizes="(max-width: 1160px) 94vw, 1080px" priority />
        </div>
      </section>

      <ScrollingStrip />

      <section id="features" className="landing-section landing-width mt-[-20px]" aria-labelledby="features-heading">
        <h2 id="features-heading">Inside an Interact meeting</h2>
        <div className="landing-features">
          {features.map(({ title, description, icon }) => (
            <article key={title}>
              <span className="feature-icon"><Icon name={icon} size={24} /></span>
              <h3>{title}</h3>
              <p>{description}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="workflow" className="landing-width landing-schedule" aria-labelledby="schedule-heading">
        <div className="schedule-copy">
          <h2 id="schedule-heading">Make room for your next meeting</h2>
          <p>Pick a time and share the invitation. Your dashboard keeps the meeting details and join link together, ready when you are.</p>
          <Link className="landing-text-link" href="/schedule">Schedule a meeting <span aria-hidden="true">→</span></Link>
        </div>
        <div className="agenda-preview">
          <Image src={agendaImage} alt="Upcoming meetings in Interact, with start times and invitation links for a design review and a team catch-up" sizes="(max-width: 760px) 84vw, 535px" />
        </div>
      </section>

      <LandingPlans />
      <LandingStories />

      <section id="faq" className="landing-width landing-section landing-faq" aria-labelledby="faq-heading">
        <h2 id="faq-heading">Frequently asked questions</h2>
        <div>
          {questions.map(([question, answer]) => (
            <details key={question} className="faq-item">
              <summary>{question}<span aria-hidden="true" /></summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </section>
      <footer className="landing-footer">
        <div className="landing-width footer-content">
          <div className="footer-brand">
            <a className="landing-wordmark" href="#top" aria-label="Interact home">Interact</a>
            <p>Meet face to face, wherever you are.</p>
          </div>
          <nav aria-label="Footer navigation" className="footer-links">
            <div>
              <h3>Meetings</h3>
              <a href="#meetings">Overview</a>
              <a href="#features">Meeting features</a>
              <a href="#workflow">Scheduling</a>
              <a href="#pricing">Plans and pricing</a>
            </div>
            <div>
              <h3>Get started</h3>
              <Link href="/home">Dashboard</Link>
              <Link href="/schedule">Schedule a meeting</Link>
              <a href="#meetings">Start or join a meeting</a>
            </div>
            <div>
              <h3>Explore</h3>
              <a href="#faq">Frequently asked questions</a>
              <a href="#features">Audio and video</a>
              <a href="#faq">Joining a meeting</a>
              <a href="#top">Back to top ↑</a>
            </div>
          </nav>
        </div>
        <div className="landing-width footer-bottom">© Interact</div>
      </footer>
    </main>
  );
}

