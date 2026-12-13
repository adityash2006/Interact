"use client";
import { useState } from "react";

import { plans, rupees } from "@/lib/landing-plans";

export default function LandingPlans() {
  const [yearly, setYearly] = useState(false);
  return (
    <section id="pricing" className="landing-width landing-section landing-plans" aria-labelledby="plans-heading">
      <h2 id="plans-heading">Plans and pricing<br />for Interact Workplace</h2>
      <p className="plans-note">Preview plans · Prices in INR</p>
      <div className="plan-period" aria-label="Price display" role="group">
        <button aria-pressed={!yearly} onClick={() => setYearly(false)}>Per month</button>
        <button aria-pressed={yearly} onClick={() => setYearly(true)}>Per year</button>
      </div>
      <div className="plan-grid">
        {plans.map(plan => (
          <article id={`pricing-${plan.name.toLowerCase()}`} key={plan.name} className={"plan-card" + (plan.name === "Pro" ? " plan-pro" : "")}>
            <header><h3>Workplace<br />{plan.name}</h3><small>{plan.seats}</small></header>
            <p className="plan-price">{plan.monthly ? rupees.format(plan.monthly * (yearly ? 12 : 1)) : "Free"}</p>
            <p>{plan.monthly ? (yearly ? "per user, per year" : "per user/month, billed annually") : "Free to get started"}</p>
            <p className="plan-description">{plan.description}</p>
            <div className="plan-features">
             
              <ul>{plan.features.map(feature => <li key={feature}>{feature}</li>)}</ul>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
