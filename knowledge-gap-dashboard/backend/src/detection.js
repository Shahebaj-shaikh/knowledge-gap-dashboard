/**
 * detection.js
 * -------------------------------------------------------------
 * Helpers used to classify an incoming question and to find
 * likely duplicates among already-logged pending questions.
 *
 * NONE of this is a real ML model — it's a set of clear, tunable
 * rules that stand in for whatever confidence score your actual
 * AI agent produces. In production, `confidence` should come
 * straight from your agent/LLM pipeline (e.g. retrieval score,
 * log-prob based confidence, or a judge model), and this file's
 * job shrinks to just the threshold + similarity logic.
 * -------------------------------------------------------------
 */

const LOW_CONFIDENCE_THRESHOLD = Number(process.env.LOW_CONFIDENCE_THRESHOLD || 60);
const DUPLICATE_SIMILARITY_THRESHOLD = Number(process.env.DUPLICATE_SIMILARITY_THRESHOLD || 0.4);

/**
 * Decide the detection "type" bucket for dashboard display.
 * @param {number} confidence 0-100
 * @param {boolean} hallucinationFlag - set true if the caller's
 *   pipeline determined the answer wasn't grounded in retrieved
 *   knowledge (e.g. no supporting KB chunk above a similarity floor).
 */
function classify(confidence, hallucinationFlag = false) {
  if (hallucinationFlag) return "hallucination";
  if (confidence <= 0) return "unanswered";
  if (confidence < LOW_CONFIDENCE_THRESHOLD) return "low_confidence";
  return "low_confidence"; // logged at all only if caller decided it needed review
}

function keywordSet(str) {
  return new Set(
    String(str)
      .toLowerCase()
      .replace(/[^a-z0-9 ]/g, "")
      .split(" ")
      .filter((w) => w.length > 3)
  );
}

function similarity(a, b) {
  const A = keywordSet(a);
  const B = keywordSet(b);
  if (A.size === 0 || B.size === 0) return 0;
  let overlap = 0;
  A.forEach((w) => {
    if (B.has(w)) overlap += 1;
  });
  return overlap / Math.min(A.size, B.size);
}

/**
 * Find existing pending questions similar enough to `question`
 * to be considered duplicates.
 */
function findDuplicates(question, existingQuestions) {
  return existingQuestions
    .filter((q) => q.status === "pending")
    .map((q) => ({ question: q, score: similarity(question, q.question) }))
    .filter((r) => r.score >= DUPLICATE_SIMILARITY_THRESHOLD)
    .sort((a, b) => b.score - a.score);
}

/**
 * Group an array of pending questions into duplicate clusters.
 * Returns [{ primary, dupes: [...] }]
 */
function clusterDuplicates(pendingQuestions) {
  const groups = [];
  const used = new Set();
  for (let i = 0; i < pendingQuestions.length; i++) {
    if (used.has(pendingQuestions[i].id)) continue;
    const matches = [];
    for (let j = 0; j < pendingQuestions.length; j++) {
      if (i === j || used.has(pendingQuestions[j].id)) continue;
      if (similarity(pendingQuestions[i].question, pendingQuestions[j].question) >= DUPLICATE_SIMILARITY_THRESHOLD) {
        matches.push(pendingQuestions[j]);
      }
    }
    if (matches.length) {
      used.add(pendingQuestions[i].id);
      matches.forEach((m) => used.add(m.id));
      groups.push({ primary: pendingQuestions[i], dupes: matches });
    }
  }
  return groups;
}

module.exports = {
  classify,
  similarity,
  findDuplicates,
  clusterDuplicates,
  LOW_CONFIDENCE_THRESHOLD,
  DUPLICATE_SIMILARITY_THRESHOLD,
};
