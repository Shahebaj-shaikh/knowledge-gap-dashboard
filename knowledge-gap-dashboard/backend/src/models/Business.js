const { Schema, model } = require("mongoose");

/**
 * A minimal stand-in for "which company/client this data belongs to."
 * In a real Cati integration, this would NOT be its own collection —
 * businessId would come from whatever account/auth system already
 * identifies a business in the main platform. This model exists so
 * the demo dashboard has something to select from and to isolate
 * seeded demo data per business.
 */
const businessSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    industry: { type: String, default: "General" },
    // Known agent ids/names for this business — in production these
    // would come from Cati's own agent-configuration records.
    agents: { type: [String], default: [] },
  },
  { versionKey: false }
);

businessSchema.set("toJSON", {
  transform: (_doc, ret) => {
    delete ret._id;
    return ret;
  },
});

module.exports = model("Business", businessSchema);
