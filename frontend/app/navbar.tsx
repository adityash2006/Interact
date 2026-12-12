"use client";

import { useEffect, useState } from "react";

function Chevron() {
  return <svg aria-hidden="true" width="12" height="12" viewBox="0 0 12 12" fill="none" className="shrink-0"><path d="m2.5 4.5 3.5 3.5 3.5-3.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 4);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  return (
    <header className={`landing-navbar sticky top-0 z-50 flex h-[76px] items-center justify-between px-5 transition-[background-color,box-shadow,color] duration-200 lg:px-8 ${scrolled ? "bg-white shadow-sm" : "at-top bg-transparent"}`}>
      <div className="flex items-center gap-8 xl:gap-10">
        <a href="#top" className="text-[30px] font-bold tracking-[-0.07em] text-[#0b5cff]" aria-label="Interact home">Interact</a>
        <nav aria-label="Main navigation" className="hidden items-center text-[14px] font-medium text-[#00053d] lg:flex">
          <a href="#benefits" className="flex items-center gap-2 rounded-md py-[10px] pr-4 pl-2.5 hover:text-blue-600">Products <Chevron /></a>
          <span className="mx-1 h-7 w-px bg-slate-300" aria-hidden="true" />
          <a href="#meetings" className="flex items-center gap-2 rounded-md py-[10px] pr-4 pl-2.5 hover:text-blue-600"><span className="grid h-6 w-6 place-items-center rounded-md bg-[#0b5cff] text-white"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M4 6.5A2.5 2.5 0 0 0 1.5 9v6A2.5 2.5 0 0 0 4 17.5h9a2.5 2.5 0 0 0 2.5-2.5V9A2.5 2.5 0 0 0 13 6.5H4Zm13 3.2v4.6l4.06 2.36A.63.63 0 0 0 22 16.1V7.9a.63.63 0 0 0-.94-.55L17 9.7Z" /></svg></span>Meetings</a>
          <a href="#features" className="flex items-center gap-2 rounded-md py-[10px] pr-4 pl-2.5 hover:text-blue-600">Features <Chevron /></a>
          <a href="#pricing" className="rounded-md py-[10px] pr-4 pl-2.5 hover:text-blue-600">Pricing</a>
        </nav>
      </div>
      <div className="landing-nav-actions flex items-center gap-3 text-[14px] font-semibold text-[#00053d]"><a href="#features" className="hidden px-3 md:block">Explore</a><a href="#pricing" className="hidden h-[46px] items-center justify-center rounded-xl bg-[#e6f0ff] px-5 py-1 sm:inline-flex">See plans</a><a href="/home" className="inline-flex h-[46px] items-center justify-center rounded-xl bg-[#0b5cff] px-5 py-1 text-white transition hover:bg-blue-700">Dashboard</a><details className="relative lg:hidden"><summary className="cursor-pointer list-none rounded-lg p-2 text-2xl" aria-label="Open menu">☰</summary><nav aria-label="Mobile navigation" className="absolute right-0 top-12 flex w-48 flex-col gap-4 rounded-xl border border-blue-100 bg-white p-5 shadow-xl"><a href="#benefits">Products</a><a href="#meetings">Meetings</a><a href="#features">Features</a><a href="#pricing">Pricing</a></nav></details></div>
    </header>
  );
}
