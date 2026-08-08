/**
 * Simulates the voice agent pipeline calling POST /api/questions/detect
 * after calls it couldn't confidently handle. Useful for demoing the
 * dashboard's live capture without a real agent wired up yet.
 *
 * Usage: npm run simulate                 (auto-picks the first seeded business)
 *        BUSINESS_ID=xxxx npm run simulate (target a specific business)
 */
const fetch = require("node-fetch");

const API_BASE = process.env.API_BASE || "http://localhost:4000";

const QUESTIONS = [
  { q: "Can I get a callback instead of waiting on hold?", cat: "Support Issue" },
  { q: "Do you have same-day availability this week?", cat: "Booking & Scheduling" },
  { q: "Is there a discount for paying the full amount upfront?", cat: "Pricing" },
  { q: "Can someone else pick this up on my behalf?", cat: "Support Issue" },
  { q: "What happens if I need to cancel last minute?", cat: "Support Issue" },
];
const LANGUAGES = ["English", "Spanish", "Hindi"];

function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function randomType() { return pick(["unanswered", "low_confidence", "hallucination"]); }

async function getBusinessId() {
  if (process.env.BUSINESS_ID) return process.env.BUSINESS_ID;
  const res = await fetch(`${API_BASE}/api/businesses`);
  const data = await res.json();
  if (!data.businesses || !data.businesses.length) {
    throw new Error("No businesses found — run `npm run seed` first, or set BUSINESS_ID.");
  }
  console.log(`No BUSINESS_ID set, using "${data.businesses[0].name}" (${data.businesses[0].id})`);
  return data.businesses[0].id;
}

async function fireOne(businessId, agentIds) {
  const item = pick(QUESTIONS);
  const type = randomType();
  const confidence = type === "unanswered" ? Math.round(Math.random() * 15)
    : type === "low_confidence" ? 25 + Math.round(Math.random() * 30)
    : 40 + Math.round(Math.random() * 25);

  const body = {
    businessId,
    agentId: agentIds.length ? pick(agentIds) : null,
    question: item.q,
    category: item.cat,
    confidence,
    hallucinationRisk: type === "hallucination",
    language: pick(LANGUAGES),
    transcript: "Simulated call transcript excerpt for live-demo purposes.",
    callId: `sim_${Date.now()}`,
  };

  try {
    const res = await fetch(`${API_BASE}/api/questions/detect`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    console.log(`[simulate] posted "${item.q.slice(0, 40)}..." ->`, res.status, data.question?.id || data.error);
  } catch (err) {
    console.error("[simulate] failed to reach API:", err.message);
  }
}

async function main() {
  const businessId = await getBusinessId();
  const bizRes = await fetch(`${API_BASE}/api/businesses`);
  const bizData = await bizRes.json();
  const business = (bizData.businesses || []).find((b) => b.id === businessId);
  const agentIds = business?.agents || [];

  console.log(`Simulating live detected questions for business ${businessId} every 8s. Ctrl+C to stop.`);
  fireOne(businessId, agentIds);
  setInterval(() => fireOne(businessId, agentIds), 8000);
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
