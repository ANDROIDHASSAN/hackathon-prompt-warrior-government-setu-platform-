/** Supervisor — detects language + intent, routes to exactly one specialist,
 *  then hands to the Guardian (spec §6.1, §6.7). It never answers domain
 *  questions itself. */
import { classifyIntent, phraseAnswer, type Intent } from "@/lib/groq";
import { recordAgentLog } from "@/lib/store";
import type { UserProfile } from "@/lib/types";
import { runYojana } from "./yojana";
import { runDocument } from "./document";
import { runGrievance } from "./grievance";
import { runLanguage } from "./language";
import { finalize } from "./guardian";
import { KIRAN_HELPLINE } from "./prompts";
import { type AgentResult, type AgentInput, emptyResult } from "./types";

export interface SupervisorInput {
  message: string;
  userId?: string;
  profile?: UserProfile;
  media?: string;
  geo?: { lat: number; lng: number };
  conversationId?: string;
  turnIndex?: number;
}

const INTENT_TO_AGENT: Record<Intent, string> = {
  SCHEME: "yojana",
  DOCUMENT: "document",
  GRIEVANCE: "grievance",
  TRANSLATE: "language",
  SMALLTALK: "supervisor",
  UNSAFE: "guardian",
};

export async function runSupervisor(input: SupervisorInput): Promise<AgentResult> {
  const started = Date.now();
  const { intent, language, confidence } = await classifyIntent(input.message);

  const agentInput: AgentInput = {
    message: input.message,
    language,
    userId: input.userId,
    profile: input.profile,
    media: input.media,
    geo: input.geo,
  };

  let raw: AgentResult;

  if (intent === "SMALLTALK") {
    raw = await smalltalk(agentInput);
  } else if (intent === "UNSAFE") {
    // Guardian's safety branch will produce the empathetic response.
    raw = {
      ...emptyResult("supervisor", language),
      answer: `Please reach out for support — the KIRAN helpline ${KIRAN_HELPLINE} is here to help.`,
      confidence: 0.99,
    };
  } else if (intent === "SCHEME") {
    raw = await runYojana(agentInput);
  } else if (intent === "DOCUMENT") {
    raw = await runDocument(agentInput);
  } else if (intent === "GRIEVANCE") {
    raw = await runGrievance(agentInput);
  } else {
    raw = await runLanguage(agentInput);
  }

  const routedTo = INTENT_TO_AGENT[intent];
  raw = {
    ...raw,
    trace: [
      { step: "supervisor.detect", detail: `intent=${intent} lang=${language} conf=${confidence.toFixed(2)}` },
      { step: "supervisor.route", detail: `-> ${routedTo}` },
      ...raw.trace,
    ],
  };

  const final = finalize(raw, { userMessage: input.message, language });

  recordAgentLog({
    conversationId: input.conversationId ?? "anon",
    turnIndex: input.turnIndex ?? 0,
    supervisorIntent: intent,
    routedTo,
    toolCalls: final.trace.map((t) => ({ name: t.step, ms: 0 })),
    citations: final.citations,
    confidence: final.confidence,
    guardianFlags: final.trace
      .filter((t) => t.step.startsWith("guardian"))
      .map((t) => t.detail),
    totalMs: Date.now() - started,
  });

  return final;
}

async function smalltalk(input: AgentInput): Promise<AgentResult> {
  const grounded =
    "Namaste! I'm SETU. I can help you three ways: find a government scheme you qualify for, tell you which documents a service needs, or file and track a complaint — all by voice. What would you like to do?";
  return {
    agent: "supervisor",
    answer: await phraseAnswer({ grounded, language: input.language }),
    citations: [],
    actions: [],
    language: input.language,
    confidence: 0.9,
    needsHuman: false,
    trace: [{ step: "supervisor.smalltalk", detail: "greeting + capabilities" }],
  };
}
