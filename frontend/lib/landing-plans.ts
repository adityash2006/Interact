export const plans = [
  { name: "Basic", seats: "1 user", monthly: 0, description: "For everyday conversations.", features: ["Instant meetings", "Personal invite links", "Audio and video controls"] },
  { name: "Pro", seats: "1–99 users", monthly: 1239.25, description: "For individuals and small teams.", features: ["Everything in Basic", "Team scheduling", "Shared meeting spaces"] },
  { name: "Business", seats: "1–250 users", monthly: 1704.25, description: "For growing organizations.", features: ["Everything in Pro", "Centralized administration", "Organization-wide settings"] },
];

export const rupees = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });
