const express = require("express");
const store = require("../store");

const router = express.Router();

const wrap = (fn) => (req, res) => fn(req, res).catch((err) => {
  console.error(err);
  res.status(500).json({ error: err.message || "Internal server error" });
});

function requireBusinessId(req, res) {
  const { businessId } = req.query;
  if (!businessId) {
    res.status(400).json({ error: "`businessId` query param is required" });
    return null;
  }
  return businessId;
}

// GET /api/analytics/summary?businessId=...
router.get("/summary", wrap(async (req, res) => {
  const businessId = requireBusinessId(req, res);
  if (!businessId) return;
  const all = await store.listQuestions({ businessId });
  const pending = all.filter((q) => q.status === "pending");
  const learned = all.filter((q) => q.status === "learned");

  const avgConfidence = pending.length
    ? Math.round(pending.reduce((a, q) => a + q.confidence, 0) / pending.length)
    : 0;
  const coverage = all.length ? Math.round((learned.length / all.length) * 100) : 0;

  res.json({
    pendingCount: pending.length,
    avgConfidence,
    coverage,
    learnedCount: learned.length,
    totalCount: all.length,
  });
}));

// GET /api/analytics/top-gaps?businessId=...
router.get("/top-gaps", wrap(async (req, res) => {
  const businessId = requireBusinessId(req, res);
  if (!businessId) return;
  const all = await store.listQuestions({ businessId });
  const byQuestion = {};
  all.forEach((q) => {
    byQuestion[q.question] = (byQuestion[q.question] || 0) + (q.occurrences || 1);
  });
  const top = Object.entries(byQuestion)
    .map(([question, occurrences]) => ({ question, occurrences }))
    .sort((a, b) => b.occurrences - a.occurrences)
    .slice(0, 8);
  res.json({ topGaps: top });
}));

// GET /api/analytics/confidence-distribution?businessId=...
router.get("/confidence-distribution", wrap(async (req, res) => {
  const businessId = requireBusinessId(req, res);
  if (!businessId) return;
  const all = await store.listQuestions({ businessId });
  const buckets = [
    { range: "0-20", min: 0, max: 20 },
    { range: "21-40", min: 21, max: 40 },
    { range: "41-60", min: 41, max: 60 },
    { range: "61-80", min: 61, max: 80 },
    { range: "81-100", min: 81, max: 100 },
  ];
  const distribution = buckets.map((b) => ({
    range: b.range,
    count: all.filter((q) => q.confidence >= b.min && q.confidence <= b.max).length,
  }));
  res.json({ distribution });
}));

// GET /api/analytics/agents?businessId=...
// Per-agent breakdown within a business — a business may run more than
// one Cati agent (e.g. a sales line and a support line).
router.get("/agents", wrap(async (req, res) => {
  const businessId = requireBusinessId(req, res);
  if (!businessId) return;
  const all = await store.listQuestions({ businessId });
  const agentIds = [...new Set(all.map((q) => q.agentId || "Unassigned"))];
  const data = agentIds.map((agentId) => ({
    agent: agentId,
    pending: all.filter((q) => (q.agentId || "Unassigned") === agentId && q.status === "pending").length,
    learned: all.filter((q) => (q.agentId || "Unassigned") === agentId && q.status === "learned").length,
  }));
  res.json({ agents: data });
}));

// GET /api/analytics/detection-mix?businessId=...
router.get("/detection-mix", wrap(async (req, res) => {
  const businessId = requireBusinessId(req, res);
  if (!businessId) return;
  const all = await store.listQuestions({ businessId });
  const types = ["unanswered", "low_confidence", "hallucination"];
  const mix = types.map((t) => ({
    type: t,
    count: all.filter((q) => q.type === t).length,
  }));
  res.json({ mix });
}));

// GET /api/analytics/growth?businessId=...  — learned questions per day
router.get("/growth", wrap(async (req, res) => {
  const businessId = requireBusinessId(req, res);
  if (!businessId) return;
  const articles = await store.listKbArticles({ businessId });
  const dayBuckets = {};
  articles.forEach((a) => {
    const day = new Date(a.createdAt).toISOString().slice(0, 10);
    dayBuckets[day] = (dayBuckets[day] || 0) + 1;
  });
  const days = Object.keys(dayBuckets).sort();
  let cumulative = 0;
  const growth = days.map((day) => {
    cumulative += dayBuckets[day];
    return { day, learned: cumulative };
  });
  res.json({ growth });
}));

module.exports = router;
