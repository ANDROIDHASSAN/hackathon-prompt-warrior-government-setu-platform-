import { z } from "zod";

/** Shared agent contract (spec §6.0). Every agent returns an AgentResult; the
 *  Guardian validates it before the citizen sees it. This uniform shape is what
 *  makes the transparent Agent Activity panel and the tests possible. */
export const CitationSchema = z.object({
  sourceId: z.string(),
  title: z.string(),
  url: z.string().url().optional(),
  snippet: z.string().max(400),
});
export type Citation = z.infer<typeof CitationSchema>;

export const AgentNameSchema = z.enum([
  "supervisor",
  "yojana",
  "document",
  "grievance",
  "language",
  "guardian",
]);
export type AgentName = z.infer<typeof AgentNameSchema>;

export const ActionSchema = z.object({
  type: z.enum([
    "file_complaint",
    "fetch_document",
    "recommend_scheme",
    "translate",
    "none",
  ]),
  payload: z.record(z.string(), z.unknown()).optional(),
});
export type AgentAction = z.infer<typeof ActionSchema>;

export const TraceStepSchema = z.object({
  step: z.string(),
  detail: z.string(),
});
export type TraceStep = z.infer<typeof TraceStepSchema>;

export const AgentResultSchema = z.object({
  agent: AgentNameSchema,
  answer: z.string(),
  citations: z.array(CitationSchema).default([]),
  actions: z.array(ActionSchema).default([]),
  language: z.string(),
  confidence: z.number().min(0).max(1),
  needsHuman: z.boolean().default(false),
  trace: z.array(TraceStepSchema).default([]),
});
export type AgentResult = z.infer<typeof AgentResultSchema>;

/** Input passed from the supervisor to each specialist. */
export interface AgentInput {
  message: string;
  language: string;
  userId?: string;
  profile?: import("@/lib/types").UserProfile;
  media?: string;
  geo?: { lat: number; lng: number };
}

export function emptyResult(agent: AgentName, language: string): AgentResult {
  return {
    agent,
    answer: "",
    citations: [],
    actions: [],
    language,
    confidence: 0.5,
    needsHuman: false,
    trace: [],
  };
}
