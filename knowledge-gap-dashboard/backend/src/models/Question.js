const { Schema, model } = require("mongoose");

/**
 * A detected knowledge gap from a phone call handled by a Cati voice
 * agent. Scoped to a business (tenant) and, where known, a specific
 * agent within that business — a business may run more than one
 * agent (e.g. a sales line and a support line).
 */
const questionSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    businessId: { type: String, required: true, index: true },
    agentId: { type: String, default: null, index: true },

    question: { type: String, required: true },
    confidence: { type: Number, required: true, min: 0, max: 100 },
    type: { type: String, enum: ["unanswered", "low_confidence", "hallucination"], required: true },
    status: { type: String, enum: ["pending", "approved", "rejected", "learned"], default: "pending", index: true },
    category: { type: String, default: "Other" },
    language: { type: String, default: "English" },

    // Call-specific context, in place of generic "chat" fields
    callId: { type: String, default: null },
    transcript: { type: String, default: "" }, // excerpt of the call transcript around the gap
    callerPhone: { type: String, default: null }, // store masked/last-4 only if you populate this

    kbSuggestions: { type: [String], default: [] },
    urls: { type: [String], default: [] },
    attachments: { type: [String], default: [] },
    editedAnswer: { type: String, default: "" },
    occurrences: { type: Number, default: 1 },
    timestamp: { type: Number, required: true },
    updatedAt: { type: Number, default: () => Date.now() },
  },
  { versionKey: false }
);

questionSchema.set("toJSON", {
  transform: (_doc, ret) => {
    delete ret._id;
    return ret;
  },
});

module.exports = model("Question", questionSchema);
