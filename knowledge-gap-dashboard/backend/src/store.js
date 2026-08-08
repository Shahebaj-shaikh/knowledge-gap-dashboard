/**
 * store.js
 * -------------------------------------------------------------
 * Data access layer, backed by MongoDB via Mongoose.
 *
 * Every route file talks ONLY to the functions exported here.
 * Everything question/KB-related is expected to be scoped by
 * businessId (tenant) — callers should always pass it when listing.
 * -------------------------------------------------------------
 */

const Question = require("./models/Question");
const KbArticle = require("./models/KbArticle");
const Business = require("./models/Business");

/* ---------------------------- Questions ---------------------------- */

async function listQuestions(filters = {}) {
  const query = {};
  if (filters.businessId) query.businessId = filters.businessId;
  if (filters.agentId && filters.agentId !== "All") query.agentId = filters.agentId;
  if (filters.status) query.status = filters.status;
  if (filters.type) query.type = filters.type;
  if (filters.search) query.question = { $regex: filters.search, $options: "i" };

  const docs = await Question.find(query).sort({ timestamp: -1 }).lean();
  return docs.map(stripMongoId);
}

async function getQuestion(id) {
  const doc = await Question.findOne({ id }).lean();
  return doc ? stripMongoId(doc) : null;
}

async function insertQuestion(question) {
  const doc = await Question.create(question);
  return stripMongoId(doc.toObject());
}

async function updateQuestion(id, patch) {
  const doc = await Question.findOneAndUpdate(
    { id },
    { ...patch, updatedAt: Date.now() },
    { new: true }
  ).lean();
  return doc ? stripMongoId(doc) : null;
}

async function deleteQuestion(id) {
  const res = await Question.deleteOne({ id });
  return res.deletedCount > 0;
}

// Merging is restricted to the same business by the caller (routes
// layer) — both ids should already come from the same businessId's
// question list, so we don't re-check tenancy here.
async function mergeQuestions(targetId, sourceId) {
  const [target, source] = await Promise.all([
    Question.findOne({ id: targetId }),
    Question.findOne({ id: sourceId }),
  ]);
  if (!target || !source) return null;
  if (target.businessId !== source.businessId) return null; // never merge across tenants

  target.occurrences = (target.occurrences || 1) + (source.occurrences || 1);
  target.updatedAt = Date.now();
  await target.save();
  await Question.deleteOne({ id: sourceId });

  return stripMongoId(target.toObject());
}

/* ---------------------------- KB articles ---------------------------- */

async function listKbArticles(filters = {}) {
  const query = {};
  if (filters.businessId) query.businessId = filters.businessId;
  const docs = await KbArticle.find(query).sort({ createdAt: -1 }).lean();
  return docs.map(stripMongoId);
}

async function insertKbArticle(article) {
  const doc = await KbArticle.create(article);
  return stripMongoId(doc.toObject());
}

/* ---------------------------- Businesses ---------------------------- */

async function listBusinesses() {
  const docs = await Business.find({}).sort({ name: 1 }).lean();
  return docs.map(stripMongoId);
}

async function getBusiness(id) {
  const doc = await Business.findOne({ id }).lean();
  return doc ? stripMongoId(doc) : null;
}

/* ---------------------------- helpers ---------------------------- */

function stripMongoId(doc) {
  const { _id, __v, ...rest } = doc;
  return rest;
}

module.exports = {
  listQuestions,
  getQuestion,
  insertQuestion,
  updateQuestion,
  deleteQuestion,
  mergeQuestions,
  listKbArticles,
  insertKbArticle,
  listBusinesses,
  getBusiness,
};
