// @ts-nocheck — Mongoose's deep Schema/InferSchemaType generics cause pathological
// tsc memory use (OOM) during `next build`. This file is standalone (only the
// optional Atlas ingest/seed scripts import it) and is validated at runtime, so
// we skip type-checking it here rather than degrade the whole build.
/**
 * Mongoose schemas (spec §8). These define the persistent shape for MongoDB
 * Atlas. The app runs on the in-memory store by default; when MONGODB_URI is
 * set, `scripts/ingest.ts` embeds + upserts the scheme corpus here and Atlas
 * Vector Search (index ATLAS_VECTOR_INDEX over `embedding`) powers RAG.
 *
 * Models are registered lazily and guarded so importing this file never opens a
 * connection on its own.
 */
import mongoose, { Schema, type Model } from "mongoose";

function model<T>(name: string, schema: Schema): Model<T> {
  return (mongoose.models[name] as Model<T>) ?? mongoose.model<T>(name, schema);
}

const UserSchema = new Schema(
  {
    name: { type: String, required: true },
    phoneHash: { type: String, index: true }, // sha256(phone), never raw
    email: { type: String, index: true, sparse: true },
    preferredLanguage: { type: String, default: "hi" },
    profile: {
      age: Number,
      gender: { type: String, enum: ["male", "female", "other", "unspecified"] },
      annualIncome: Number,
      occupation: String,
      state: String,
      district: String,
      category: { type: String, enum: ["general", "obc", "sc", "st", "ews", "unspecified"] },
      disabilities: [String],
    },
    consent: {
      digilocker: { type: Boolean, default: false },
      dataProcessing: { type: Boolean, default: false },
      consentedAt: Date,
    },
    role: { type: String, enum: ["citizen", "admin", "super-admin"], default: "citizen" },
  },
  { timestamps: true },
);

const SchemeSchema = new Schema(
  {
    schemeId: { type: String, unique: true, index: true },
    name: { type: String, required: true },
    ministry: String,
    level: { type: String, enum: ["central", "state"] },
    state: String,
    category: { type: String, index: true },
    summary: String,
    benefits: String,
    eligibility: {
      minAge: Number,
      maxAge: Number,
      maxIncome: Number,
      gender: [String],
      occupation: [String],
      states: [String],
      categories: [String],
    },
    documentsRequired: [String],
    applyUrl: String,
    sourceUrl: String,
    embedding: { type: [Number], index: false },
    lang: { type: String, default: "en" },
  },
  { timestamps: true },
);

const ComplaintSchema = new Schema(
  {
    trackingId: { type: String, unique: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", index: true },
    rawText: String,
    department: { type: String, index: true },
    category: String,
    priority: { type: String, enum: ["low", "medium", "high", "critical"] },
    severityFromVision: String,
    mediaUrl: String,
    geo: { lat: Number, lng: Number },
    address: String,
    status: {
      type: String,
      enum: ["filed", "acknowledged", "in_progress", "resolved", "escalated"],
      default: "filed",
      index: true,
    },
    slaDueAt: Date,
    timeline: [{ status: String, note: String, at: { type: Date, default: Date.now } }],
    language: String,
    nagarSevakName: String,
    nagarSevakPhone: String,
    nagarSevakMessage: String,
    nagarSevakMessageStatus: String,
  },
  { timestamps: true },
);

const ServiceSchema = new Schema(
  {
    serviceId: { type: String, unique: true },
    name: String,
    department: String,
    documentsRequired: [{ name: String, viaDigiLocker: Boolean }],
    steps: [String],
    officialUrl: String,
    sla: Number,
  },
  { timestamps: true },
);

const ConversationSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", index: true },
    language: String,
    turns: [
      {
        role: { type: String, enum: ["user", "assistant"] },
        text: String,
        audioUrl: String,
        at: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true },
);

const AgentLogSchema = new Schema(
  {
    conversationId: { type: Schema.Types.ObjectId, ref: "Conversation", index: true },
    turnIndex: Number,
    supervisorIntent: String,
    routedTo: String,
    toolCalls: [{ name: String, inputRedacted: Object, ms: Number }],
    citations: [Object],
    confidence: Number,
    guardianFlags: [String],
    totalMs: Number,
  },
  { timestamps: true },
);

export const UserModel = model("User", UserSchema);
export const SchemeModel = model("Scheme", SchemeSchema);
export const ComplaintModel = model("Complaint", ComplaintSchema);
export const ServiceModel = model("Service", ServiceSchema);
export const ConversationModel = model("Conversation", ConversationSchema);
export const AgentLogModel = model("AgentLog", AgentLogSchema);
