import Image from "next/image";
import heroImage from "@/public/heroimage.png";
import ScrollingStrip from "./scrolling-strip";
import Navbar from "./navbar";
import LandingActions from "@/components/LandingActions";

const features = [
  { title: "Collaborate across teams", description: "Bring people together wherever they are with a simple way to meet and share ideas. Interact helps teams stay connected across locations, making it easier to take part in conversations and keep everyone in the loop. From a quick catch-up to a planned discussion, give your team a shared space to connect and move work forward.", image: "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1200&q=85", alt: "A person working at a laptop" },
  { title: "Make every meeting count", description: "Create a meeting in moments or schedule one for later, then share an invite link with your participants. Everyone can join with a display name and manage their own microphone and video settings. Whether you are catching up one-on-one or bringing a group together, Interact helps make joining the conversation feel straightforward.", image: "https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=1200&q=85", alt: "A team working together at laptops" },
  { title: "Streamline meeting workflows", description: "Bring your team together and make it easier to move from planning to conversation. Schedule meetings in advance, share a link with participants, and keep track of your upcoming and recent meetings in one place. With a clear view of what is ahead and what has happened, everyone can stay connected and ready for the next conversation.", image: "https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=1200&q=85", alt: "A team collaborating around a table" },
];

const plans = [
  { name: "Basic", price: "Free", detail: "For getting started", users: "1 user", action: "Get started", items: "Meetings for everyday conversations" },
  { name: "Pro", price: "More together", detail: "For personal use or small teams", users: "Small teams", action: "Explore features", items: "Everything in Basic, plus more ways to connect" },
  { name: "Business", price: "Built to grow", detail: "For larger teams", users: "Growing teams", action: "Explore features", items: "Everything in Pro, for your growing team" },
];

const footerGroups = [
  { title: "Products", links: [["Meetings", "#meetings"], ["Features", "#features"], ["Plans", "#pricing"], ["Collaboration", "#workflow"]] },
  { title: "Explore", links: [["Why Interact", "#benefits"], ["Video meetings", "#features"], ["For teams", "#workflow"], ["Pricing", "#pricing"]] },
  { title: "Get started", links: [["Discover Interact", "#meetings"], ["Explore features", "#features"], ["View plans", "#pricing"]] },
  { title: "Support", links: [["Meeting features", "#features"], ["How it works", "#workflow"], ["", "#top"]] },
];

function CameraIcon({ className = "h-5 w-5" }: { className?: string }) {
  return <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M4 6.5A2.5 2.5 0 0 0 1.5 9v6A2.5 2.5 0 0 0 4 17.5h9a2.5 2.5 0 0 0 2.5-2.5V9A2.5 2.5 0 0 0 13 6.5H4Zm13 3.2v4.6l4.06 2.36A.63.63 0 0 0 22 16.1V7.9a.63.63 0 0 0-.94-.55L17 9.7Z" /></svg>;
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return <div className="flex items-center justify-center gap-2 text-sm font-semibold text-[#0b5cff]"><span className="flex h-3 w-3 items-center justify-center rounded-full bg-blue-100"><span className="h-1 w-1 rounded-full bg-[#0b5cff]" /></span>{children}</div>;
}

export default function Home() {
  return (
    <main id="top">
      <Navbar />

      <section id="meetings" className="landing-hero mb-14 px-5 pt-14 pb-10 text-center text-white sm:pt-16 lg:pt-20">
        <div className="mx-auto flex w-fit items-center gap-3 text-sm sm:text-base"><span className="rounded-full bg-[#0b5cff] p-2 text-white"><CameraIcon className="h-4 w-4" /></span><span>Meetings for</span><span className="rounded-full bg-[#030a42] p-1 text-white"><span className="inline-block rounded-full bg-[#0b5cff] px-4 py-2">Everyone</span><span className="hidden px-4 sm:inline">Everywhere</span></span></div>
        <h1 className="mx-auto mt-7 max-w-[880px] font-serif text-[36px] leading-[1.08] tracking-[-0.035em] sm:text-5xl lg:text-[58px]">Interact Meetings: bring great conversations to life</h1>
        <p className="mx-auto mt-5 max-w-2xl text-base leading-7 sm:text-lg">Connect, collaborate, and get more done, together.</p>
        <LandingActions />
        <div className="mx-auto mt-7 grid max-w-[820px] gap-3 sm:grid-cols-3">{plans.map((plan) => <a key={plan.name} href="#pricing" className="flex items-center justify-between h-[60px] rounded-xl bg-[#faf9f9e6] p-3 text-left text-[#020a47] border border-transparent shadow-[0_10px_35px_rgba(0,0,0,.10)] transition-colors duration-100 hover:border-[#0b5cff] focus-visible:border-[#0b5cff] focus-visible:outline-none"><span><strong className="block text-base font-semibold leading-5">{plan.name}</strong><span className="block text-xs leading-4 text-slate-500">{plan.users}</span></span><span className="flex items-center gap-3 text-[#0b5cff]"><span className="text-base font-medium">{plan.name === "Basic" ? "Free" : "Explore"}</span><span className="grid h-9 w-9 place-items-center rounded-full bg-white text-xl shadow-md">→</span></span></a>)}</div>
        <div className="mx-auto mt-12 max-w-[1120px] overflow-hidden rounded-[25px] shadow-[0_8px_50px_rgba(0,0,0,.16)]">
          <Image src={heroImage} alt="Video meeting with participants and a transcript" className="-mt-[1%] h-auto w-full" sizes="(max-width: 1160px) 100vw, 1120px" priority />
        </div>
      </section>

      <ScrollingStrip />

      <section id="benefits" className="mx-auto grid max-w-[1120px] gap-12 px-6 py-28 sm:grid-cols-3 sm:gap-16"><div><div className="mb-7 grid h-16 w-16 place-items-center rounded-2xl bg-[#f2f4f8] text-3xl text-blue-600">✦</div><h2 className="font-serif text-[24px] leading-[1.2] text-[#00031f]">Make every moment count</h2><p className="mt-5 text-[14px] leading-6 text-[#00053d]">Bring your best ideas to the table with conversations that move work forward.</p></div><div><div className="mb-7 grid h-16 w-16 place-items-center rounded-2xl bg-[#f2f4f8] text-3xl text-blue-600">▤</div><h2 className="font-serif text-[24px] leading-[1.2] text-[#00031f]">Improve meeting outcomes</h2><p className="mt-5 text-[14px] leading-6 text-[#00053d]">Make collaboration feel effortless with simple tools for your whole team.</p></div><div><div className="mb-7 grid h-16 w-16 place-items-center rounded-2xl bg-[#f2f4f8] text-3xl text-blue-600">◎</div><h2 className="font-serif text-[24px] leading-[1.2] text-[#00031f]">Work from anywhere</h2><p className="mt-5 text-[14px] leading-6 text-[#00053d]">Communicate and collaborate across locations and devices.</p></div></section>

      <section id="features" className="mx-auto max-w-[1304px] px-6 pb-28">
       
        <h2 className="mx-auto mt-5 max-w-[700px] text-center font-serif text-4xl leading-[1.1] tracking-tight sm:text-5xl">Video conferencing built for modern work</h2>
        <div className="mt-16 space-y-20 sm:space-y-28">
          {features.map((feature, index) => (
            <article key={feature.title} id={index === 2 ? "workflow" : undefined} className="grid items-center gap-8 md:grid-cols-2 md:gap-12">
              <div className={index % 2 === 0 ? "md:order-2" : ""}>
                <h3 className="max-w-sm font-serif text-[28px] leading-[1.15] text-[#00031f] sm:text-[32px]">{feature.title}</h3>
                <p className="mt-7 max-w-[610px] text-[14px] leading-[1.65] text-[#00053d]">{feature.description}</p>
              </div>
              <div role="img" aria-label={feature.alt} className={`aspect-[4/3] rounded-3xl bg-cover bg-center ${index % 2 === 0 ? "md:order-1" : ""}`} style={{ backgroundImage: `url('${feature.image}')` }} />
            </article>
          ))}
        </div>
      </section>

      <section id="pricing" className="mx-auto max-w-[1280px] px-6 pb-28">
       
        <h2 className="mx-auto mt-5 max-w-xl text-center font-serif text-4xl leading-tight tracking-tight sm:text-5xl">Find your way to connect with Interact</h2>
        <p className="mt-5 text-center text-sm text-[#00053d]">From quick catch-ups to team-wide conversations.</p>
        <div className="mt-14 grid items-start gap-4 md:grid-cols-3">
          {plans.map((plan, index) => <div key={plan.name} className={`flex min-h-[410px] flex-col rounded-[20px] p-7 ${index === 1 ? "bg-[#0b5cff] text-white" : "bg-[#e6effd]"}`}>
            <div className="flex justify-between gap-4"><h3 className="text-2xl font-medium leading-6">Interact<br/>{plan.name}</h3><span className={`h-fit rounded-lg px-2 py-1 text-xs ${index === 1 ? "bg-white text-[#020a47]" : "bg-white/80"}`}>{plan.users}</span></div>
            <p className="mt-8 text-3xl font-semibold tracking-tight">{plan.price}</p><p className="mt-3 text-sm">{plan.detail}</p>
            <a href="#features" className={`mt-8 w-fit rounded-xl px-5 py-3 text-sm font-semibold ${index === 1 ? "bg-white text-[#020a47]" : "bg-[#030a42] text-white"}`}>{plan.action}</a>
            <p className="mt-9 text-sm">{plan.items}</p>
            <div className={`mt-5 border-t pt-5 text-sm ${index === 1 ? "border-white/50" : "border-blue-200"}`}>
              <h4 className="font-semibold">Explore features</h4>
              <div className="mt-6 space-y-4"><p className="flex items-center gap-3 font-semibold"><span className="rounded-md bg-white p-2 text-blue-600"><CameraIcon className="h-4 w-4" /></span> Meetings</p><p className="pl-10 leading-6">✓ &nbsp; Create and schedule meetings</p><p className="pl-10 leading-6">✓ &nbsp; Join with a meeting link</p><p className="pl-10 leading-6">✓ &nbsp; Manage your audio and video</p></div>
            </div>
          </div>)}
        </div>
      </section>

      <section id="faq" className="mx-auto max-w-[900px] px-6 pb-32">
        <h2 className="mt-5 text-center font-serif text-4xl leading-tight tracking-tight sm:text-5xl">Questions? We have answers.</h2>
        <div className="mt-12 border-t border-blue-100">
          {[
            ["How do I join an Interact meeting?", "Open the meeting link you received and enter your display name to join."],
            ["Can I schedule a meeting in advance?", "Yes. You can schedule a meeting and share its invite link with participants."],
            ["Can I control my audio and video?", "You can update your own microphone and video settings during a meeting."],
            ["Can I join a meeting again after leaving?", "Yes. Use the meeting link again to start a new join session, as long as the meeting has not ended."],
          ].map(([question, answer]) => <details key={question} className="faq-item group border-b border-blue-100 py-5"><summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">{question}<span className="text-xl font-normal text-blue-600 group-open:hidden">+</span><span className="hidden text-xl font-normal text-blue-600 group-open:inline">−</span></summary><p className="max-w-2xl pt-4 text-[14px] leading-6 text-[#00053d]">{answer}</p></details>)}
        </div>
      </section>

      <footer className="landing-footer bg-[#02072e] px-6 py-16 text-white sm:px-10 lg:px-16"><div className="mx-auto grid max-w-[1400px] gap-12 md:grid-cols-[1.5fr_3fr]"><div><a href="#top" className="text-4xl font-bold tracking-[-0.07em]">Interact</a><p className="mt-6 max-w-xs text-sm leading-6 text-blue-100">Bringing people together, wherever work happens.</p><a href="#meetings" className="mt-8 inline-block rounded-xl bg-white px-5 py-3 text-sm font-semibold text-[#020a47]">Discover Interact</a></div><div className="grid grid-cols-2 gap-10 sm:grid-cols-4">{footerGroups.map((group) => <div key={group.title}><h3 className="mb-6 text-lg font-bold">{group.title}</h3><ul className="space-y-4 text-base text-white">{group.links.map(([label, href]) => <li key={label}><a className="hover:underline" href={href}>{label}</a></li>)}</ul></div>)}</div></div><div className="mx-auto mt-20 flex max-w-[1400px] flex-col justify-between gap-4 border-t border-white/20 pt-6 text-xs text-blue-100 sm:flex-row"><span>© Interact. Made for meaningful connection.</span></div></footer>
    </main>
  );
}



