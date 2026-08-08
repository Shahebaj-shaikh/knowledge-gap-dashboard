const { Schema, model } = require("mongoose");

const kbArticleSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    businessId: { type: String, required: true, index: true },
    agentId: { type: String, default: null, index: true },

    question: { type: String, required: true },
    answer: { type: String, required: true },
    category: { type: String, default: "Other" },
    language: { type: String, default: "English" },
    urls: { type: [String], default: [] },
    attachments: { type: [String], default: [] },
    sourceQuestionId: { type: String, required: true },
    createdAt: { type: Number, required: true },
  },
  { versionKey: false }
);

kbArticleSchema.set("toJSON", {
  transform: (_doc, ret) => {
    delete ret._id;
    return ret;
  },
});

module.exports = model("KbArticle", kbArticleSchema);
