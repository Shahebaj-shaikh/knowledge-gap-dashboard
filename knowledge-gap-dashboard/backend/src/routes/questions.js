const express = require("express");
const { nanoid } = require("nanoid");
const store = require("../store");
const { classify, clusterDuplicates } = require("../detection");

module.exports = function questionsRouter(io) {
  const router = express.Router();

  const wrap = (fn) => (req, res) => fn(req, res).catch((err) => {
    console.error(err);
    res.status(500).json({ error: err.message || "Internal server error" });
  });

  // GET /api/questions?businessId=...&status=pending&agentId=...&search=refund
  // businessId is required — every question belongs to exactly one business (tenant).
  router.get("/", wrap(async (req, res) => {
    const { businessId, status, agentId, type, search } = req.query;
    if (!businessId) return res.status(400).json({ error: "`businessId` query param is required" });
    const questions = await store.listQuestions({ businessId, status, agentId, type, search });
    res.json({ questions });
  }));

  // GET /api/questions/duplicates?businessId=...
  router.get("/duplicates", wrap(async (req, res) => {
    const { businessId } = req.query;
    if (!businessId) return res.status(400).json({ error: "`businessId` query param is required" });
    const pending = await store.listQuestions({ businessId, status: "pending" });
    res.json({ groups: clusterDuplicates(pending) });
  }));

  // GET /api/questions/:id
  router.get("/:id", wrap(async (req, res) => {
    const q = await store.getQuestion(req.params.id);
    if (!q) return res.status(404).json({ error: "Question not found" });
    res.json({ question: q });
  }));

  /**
   * POST /api/questions/detect
   * -------------------------------------------------------------
   * This is the endpoint the VOICE AGENT PIPELINE calls after a
   * call ends, for any question it couldn't confidently answer.
   *
   * Body:
   * {
   *   businessId: string,              required — which business/tenant this call belongs to
   *   question: string,                required
   *   confidence: number (0-100),      required — from the agent's own scoring
   *   hallucinationRisk: boolean,      optional — true if the answer wasn't grounded in KB
   *   agentId: string,                 optional — which of the business's agents took the call
   *   callId: string,                  optional — ties back to Cati's own call record
   *   transcript: string,              optional — excerpt of the call transcript around the gap
   *   language: string,                optional — language the call was conducted in
   *   category: string,                optional — intent bucket (Sales Inquiry, Booking, etc.)
   *   kbSuggestions: string[]          optional — candidate KB article ids/titles
   * }
   */
  router.post("/detect", wrap(async (req, res) => {
    const {
      businessId, question, confidence, hallucinationRisk, agentId, callId,
      transcript, language, category, kbSuggestions,
    } = req.body || {};

    if (!businessId) {
      return res.status(400).json({ error: "`businessId` (string) is required" });
    }
    if (!question || typeof question !== "string") {
      return res.status(400).json({ error: "`question` (string) is required" });
    }
    if (confidence === undefined || Number.isNaN(Number(confidence))) {
      return res.status(400).json({ error: "`confidence` (number 0-100) is required" });
    }

    const type = classify(Number(confidence), Boolean(hallucinationRisk));

    const record = {
      id: nanoid(10),
      businessId,
      agentId: agentId || null,
      question: question.trim(),
      confidence: Math.max(0, Math.min(100, Number(confidence))),
      type,
      status: "pending",
      category: category || "Other",
      language: language || "English",
      callId: callId || null,
      transcript: transcript || "",
      kbSuggestions: Array.isArray(kbSuggestions) ? kbSuggestions : [],
      urls: [],
      attachments: [],
      editedAnswer: "",
      occurrences: 1,
      timestamp: Date.now(),
      updatedAt: Date.now(),
    };

    const saved = await store.insertQuestion(record);
    io.emit("question:new", saved);
    res.status(201).json({ question: saved });
  }));

  // PATCH /api/questions/:id  — edit answer, category, add urls/attachments
  router.patch("/:id", wrap(async (req, res) => {
    const allowed = ["editedAnswer", "category", "urls", "attachments"];
    const patch = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) patch[key] = req.body[key];
    }
    const updated = await store.updateQuestion(req.params.id, patch);
    if (!updated) return res.status(404).json({ error: "Question not found" });
    io.emit("question:updated", updated);
    res.json({ question: updated });
  }));

  // POST /api/questions/:id/approve  — approves, then writes into the KB
  router.post("/:id/approve", wrap(async (req, res) => {
    const { answer, category, urls, attachments } = req.body || {};
    const existing = await store.getQuestion(req.params.id);
    if (!existing) return res.status(404).json({ error: "Question not found" });

    const finalAnswer = answer || existing.editedAnswer;
    if (!finalAnswer || !finalAnswer.trim()) {
      return res.status(400).json({ error: "An approved answer is required before approving" });
    }

    const approved = await store.updateQuestion(req.params.id, {
      status: "approved",
      editedAnswer: finalAnswer,
      category: category || existing.category,
      urls: urls || existing.urls,
      attachments: attachments || existing.attachments,
    });
    io.emit("question:updated", approved);

    // Write into the knowledge base, scoped to the same business + agent
    const kbArticle = await store.insertKbArticle({
      id: nanoid(10),
      businessId: approved.businessId,
      agentId: approved.agentId,
      question: approved.question,
      answer: finalAnswer,
      category: approved.category,
      language: approved.language,
      urls: approved.urls,
      attachments: approved.attachments,
      sourceQuestionId: approved.id,
      createdAt: Date.now(),
    });

    const learned = await store.updateQuestion(req.params.id, { status: "learned" });
    io.emit("question:updated", learned);
    io.emit("kb:article-added", kbArticle);

    res.json({ question: learned, kbArticle });
  }));

  // POST /api/questions/:id/reject
  router.post("/:id/reject", wrap(async (req, res) => {
    const updated = await store.updateQuestion(req.params.id, { status: "rejected" });
    if (!updated) return res.status(404).json({ error: "Question not found" });
    io.emit("question:updated", updated);
    res.json({ question: updated });
  }));

  // POST /api/questions/:id/merge  { sourceId } — both questions must belong to the same business
  router.post("/:id/merge", wrap(async (req, res) => {
    const { sourceId } = req.body || {};
    if (!sourceId) return res.status(400).json({ error: "`sourceId` is required" });
    const merged = await store.mergeQuestions(req.params.id, sourceId);
    if (!merged) return res.status(404).json({ error: "Question(s) not found, or they belong to different businesses" });
    io.emit("question:updated", merged);
    io.emit("question:removed", { id: sourceId });
    res.json({ question: merged });
  }));

  return router;
};
