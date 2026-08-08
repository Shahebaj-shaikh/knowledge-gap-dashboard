/**
 * Resets the MongoDB collections with a realistic, MULTI-TENANT set
 * of demo data: a few businesses, each with their own agent(s) and
 * their own isolated set of detected questions across every status.
 *
 * Usage: npm run seed   (run from inside backend/, needs MONGODB_URI set)
 */
require("dotenv").config();
const { nanoid } = require("nanoid");
const { connectDB, mongoose } = require("./db");
const Question = require("./models/Question");
const KbArticle = require("./models/KbArticle");
const Business = require("./models/Business");

const BUSINESSES = [
  {
    name: "BrightSmile Dental",
    industry: "Healthcare",
    agents: ["front-desk-agent", "billing-agent"],
    questionBank: [
      { q: "Can I reschedule my cleaning to a Saturday?", cat: "Booking & Scheduling" },
      { q: "Do you accept Delta Dental insurance?", cat: "Pricing" },
      { q: "How much does a root canal cost without insurance?", cat: "Pricing" },
      { q: "Is the office open on public holidays for emergencies?", cat: "Hours & Location" },
      { q: "Can I get a payment plan for a $2000 procedure?", cat: "Billing" },
      { q: "Do you see children under 5 years old?", cat: "Service Details" },
    ],
  },
  {
    name: "Apex Auto Sales",
    industry: "Automotive",
    agents: ["sales-agent", "service-agent"],
    questionBank: [
      { q: "Do you offer trade-in value estimates over the phone?", cat: "Sales Inquiry" },
      { q: "Is the 2022 Civic on your website still available?", cat: "Sales Inquiry" },
      { q: "Can I book a test drive for this weekend?", cat: "Booking & Scheduling" },
      { q: "What's covered under your 90-day used car warranty?", cat: "Service Details" },
      { q: "Do you finance buyers with no credit history?", cat: "Pricing" },
      { q: "How long does a routine oil change appointment take?", cat: "Service Details" },
    ],
  },
  {
    name: "Northstar Realty",
    industry: "Real Estate",
    agents: ["leasing-agent", "support-agent"],
    questionBank: [
      { q: "Is the downtown 2-bedroom listing pet friendly?", cat: "Service Details" },
      { q: "Can I schedule a viewing for tomorrow evening?", cat: "Booking & Scheduling" },
      { q: "What's the application fee and is it refundable?", cat: "Pricing" },
      { q: "Do you require first and last month's rent upfront?", cat: "Pricing" },
      { q: "Is parking included with the Maple Street unit?", cat: "Service Details" },
      { q: "How do I report a maintenance issue after hours?", cat: "Support Issue" },
    ],
  },
];

const CONTEXTS = [
  "Caller opened with a general greeting, then asked this after confirming their name and phone number.",
  "This came up right after the agent successfully answered a location question — caller stayed on the line with a follow-up.",
  "Caller sounded slightly impatient; this was the second question after the agent's first answer missed the point.",
  "Caller referenced a specific listing/vehicle/appointment number from an earlier email.",
  "Call came in outside business hours; caller left this as their main question before hanging up.",
];

const LANGUAGES = ["English", "English", "English", "Spanish", "Hindi"];
const TYPES = ["unanswered", "low_confidence", "hallucination"];

function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

function makeQuestion(business, overrides = {}) {
  const item = pick(business.questionBank);
  const type = overrides.type || pick(TYPES);
  const confidence = type === "unanswered" ? Math.round(Math.random() * 15)
    : type === "low_confidence" ? 25 + Math.round(Math.random() * 30)
    : 40 + Math.round(Math.random() * 25);
  const hoursAgo = Math.round(Math.random() * 96);
  return {
    id: nanoid(10),
    businessId: business.id,
    agentId: pick(business.agents),
    question: item.q,
    category: item.cat,
    type,
    confidence,
    status: "pending",
    language: pick(LANGUAGES),
    callId: `call_${nanoid(8)}`,
    transcript: pick(CONTEXTS),
    kbSuggestions: [`KB-${100 + Math.floor(Math.random() * 400)}: ${item.cat} overview`],
    urls: [],
    attachments: [],
    editedAnswer: "",
    occurrences: 1 + (Math.random() < 0.3 ? Math.floor(Math.random() * 4) : 0),
    timestamp: Date.now() - hoursAgo * 3600 * 1000,
    updatedAt: Date.now(),
    ...overrides,
  };
}

async function run() {
  await connectDB();

  await Business.deleteMany({});
  await Question.deleteMany({});
  await KbArticle.deleteMany({});

  const businesses = BUSINESSES.map((b) => ({
    id: nanoid(10),
    name: b.name,
    industry: b.industry,
    agents: b.agents,
    questionBank: b.questionBank, // kept in-memory only, not saved to Business doc
  }));

  await Business.insertMany(businesses.map(({ questionBank, ...rest }) => rest));

  let totalQuestions = 0;
  let totalArticles = 0;

  for (const business of businesses) {
    const questions = [];
    for (let i = 0; i < 8; i++) questions.push(makeQuestion(business));
    questions.push(makeQuestion(business, { status: "approved", occurrences: 3 }));
    questions.push(makeQuestion(business, { status: "rejected", occurrences: 1 }));
    questions.push(makeQuestion(business, { status: "learned", occurrences: 5, confidence: 90, type: "low_confidence" }));
    questions.push(makeQuestion(business, { status: "learned", occurrences: 2, confidence: 85, type: "low_confidence" }));

    const kbArticles = questions
      .filter((q) => q.status === "learned")
      .map((q) => ({
        id: nanoid(10),
        businessId: q.businessId,
        agentId: q.agentId,
        question: q.question,
        answer: `Approved answer covering: ${q.question}`,
        category: q.category,
        language: q.language,
        urls: [],
        attachments: [],
        sourceQuestionId: q.id,
        createdAt: q.timestamp,
      }));

    await Question.insertMany(questions);
    await KbArticle.insertMany(kbArticles);
    totalQuestions += questions.length;
    totalArticles += kbArticles.length;
  }

  console.log(`Seeded ${businesses.length} businesses, ${totalQuestions} questions, ${totalArticles} KB articles into MongoDB.`);
  businesses.forEach((b) => console.log(`  - ${b.name} (${b.industry}) — id: ${b.id}`));
  await mongoose.disconnect();
  process.exit(0);
}

run().catch((err) => {
  console.error("Seed failed:", err.message);
  process.exit(1);
});
