const { Schema, model } = require("mongoose");

/**
 * Agent.js
 * -------------------------------------------------------------
 * Mongoose schema reverse-engineered from a real Cati "agent"
 * document. This describes ONE configured voice agent — its
 * prompt, provider settings, knowledge base text, and the full
 * onboarding/configuration wizard state.
 *
 * Collection name: Mongoose will use "agents" by default for a
 * model named "Agent" (lowercased + pluralized). If Cati's real
 * collection is named differently, pass it explicitly as the
 * third argument to model(), e.g. model("Agent", agentSchema, "agents").
 * -------------------------------------------------------------
 */

/* ---------- configurationData.aiConfig.callContext ---------- */
const callContextSchema = new Schema(
  {
    callerName: { type: String, default: "" },
    callerFrom: { type: String, default: "" },
    callPurpose: { type: String, default: "" },
  },
  { _id: false }
);

/* ---------- configurationData.aiConfig.inboundSettings ---------- */
const inboundSettingsSchema = new Schema(
  {
    intentHandlingRules: { type: String, default: "" },
    faqs: { type: String, default: "" },
    callFlow: { type: String, default: "" },
    escalationLogic: { type: String, default: "" },
    logicExamples: { type: String, default: "" },
    intents: { type: [String], default: [] },
    entities: { type: [String], default: [] },
    fallbackResponses: { type: [String], default: [] },
    escalationRules: { type: [String], default: [] },
    apiIntegrations: { type: [String], default: [] },
  },
  { _id: false }
);

/* ---------- configurationData.aiConfig.outboundSettings ---------- */
const outboundSettingsSchema = new Schema(
  {
    callObjective: { type: String, default: "" },
    introScript: { type: String, default: "" },
    followUpQuestions: { type: [String], default: [] },
    closingStatement: { type: String, default: "" },
    objectionHandling: { type: String, default: "" },
  },
  { _id: false }
);

/* ---------- configurationData.aiConfig ---------- */
const aiConfigSchema = new Schema(
  {
    agentName: String,
    agentRole: String,
    companyName: String,
    agentGoal: String,
    selectedIndustry: String,
    selectedUseCases: { type: [String], default: [] },
    callContext: { type: callContextSchema, default: () => ({}) },

    voiceId: String,
    language: String,
    promptTone: String,
    openingLine: String,
    callType: { type: String, enum: ["Inbound", "Outbound"] },

    humanHandoff: { type: Boolean, default: false },
    forwardNumber: { type: String, default: "" },

    // Inbound call-window scheduling
    inboundTimingEnabled: { type: Boolean, default: false },
    inboundTimeStart: String,
    inboundTimeEnd: String,
    inboundAllowedStart: String,
    inboundAllowedEnd: String,

    // Outbound call-window scheduling
    outboundTimingEnabled: { type: Boolean, default: false },
    outboundTimeStart: String,
    outboundTimeEnd: String,
    outboundAllowedStart: String,
    outboundAllowedEnd: String,

    // Legacy/combined window fields (present alongside the split ones above)
    allowedTimeWindowStart: String,
    allowedTimeWindowEnd: String,

    silenceHangupSeconds: { type: Number, default: 10 },
    totalCallTimeoutSeconds: { type: Number, default: 300 },
    retryFrequency: { type: String, default: "Once" },
    retryReasons: { type: [String], default: [] },

    // Tool/function-calling config — shape varies by tool, keep flexible
    functionTools: { type: [Schema.Types.Mixed], default: [] },

    inboundSettings: { type: inboundSettingsSchema, default: () => ({}) },
    outboundSettings: { type: outboundSettingsSchema, default: () => ({}) },

    systemPrompt: { type: String, default: "" },
    agentGender: { type: String, enum: ["male", "female", "neutral"] },
  },
  { _id: false }
);

/* ---------- configurationData.businessDetails ---------- */
const businessDetailsSchema = new Schema(
  {
    name: String,
    industry: String,
    description: String,
  },
  { _id: false }
);

/* ---------- configurationData (top-level wizard state) ---------- */
const configurationDataSchema = new Schema(
  {
    promptConfirmed: { type: Boolean, default: false },
    configuredAt: Date,
    selectedTone: String,
    businessDetails: { type: businessDetailsSchema, default: () => ({}) },
    aiConfig: { type: aiConfigSchema, default: () => ({}) },
  },
  { _id: false }
);

/* ---------- whatsapp ---------- */
const whatsappSchema = new Schema(
  {
    enabled: { type: Boolean, default: false },
    accountId: { type: String, default: null },
    phoneNumberId: { type: String, default: "" },
    displayNumber: { type: String, default: "" },
  },
  { _id: false }
);

/* ---------- top-level Agent document ---------- */
const agentSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    businessId: { type: Schema.Types.ObjectId, ref: "Business", required: true, index: true },

    name: { type: String, required: true },
    prompt: { type: String, required: true }, // fully-assembled system prompt actually sent to the LLM
    agentType: { type: String, default: "support" }, // e.g. "support", "sales"
    services: { type: String, default: "" },
    notes: { type: String, default: "" }, // free-form JSON-as-string metadata (seen: onboarding source info)

    voiceId: String,
    language: String, // e.g. "hi-Latn", "en-US"
    ratePerMinute: { type: Number, default: 0 },
    engine: { type: String, default: "custom" },
    sttProvider: String, // e.g. "deepgram"
    llmProvider: String, // e.g. "anthropic"
    ttsProvider: String, // e.g. "grok"
    modelName: String, // e.g. "claude-3-5-haiku-20241022"

    // Primary knowledge base (used at call time)
    knowledgeBase: { type: String, default: "" },
    knowledgeBaseSource: { type: String, enum: ["text", "url", "file"], default: "text" },
    knowledgeBaseUrl: { type: String, default: "" },
    knowledgeBaseHash: String, // content hash, used to detect re-upload/changes

    // Secondary/duplicate KB fields (seen mirroring the primary ones above 1:1)
    agentKnowledgeBase: { type: String, default: "" },
    agentKnowledgeBaseSource: { type: String, enum: ["text", "url", "file"], default: "text" },
    agentKnowledgeBaseUrl: { type: String, default: "" },
    agentKnowledgeBaseHash: String,

    telephonyMode: String, // e.g. "vobiz_xml"
    selectedIndustry: String,
    selectedUseCases: { type: [String], default: [] },
    targetSegment: { type: Schema.Types.Mixed, default: null },

    status: { type: String, enum: ["active", "inactive", "deleted"], default: "active", index: true },

    whatsapp: { type: whatsappSchema, default: () => ({}) },
    configurationData: { type: configurationDataSchema, default: () => ({}) },
  },
  {
    timestamps: true, // manages createdAt / updatedAt automatically, matches the sample document
    versionKey: "__v",
  }
);

module.exports = model("Agent", agentSchema);