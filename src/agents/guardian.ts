/** Guardian agent — the final gate (spec §6.6, claude.md §7).
 *  grounding → PII redaction → safety → injection defense → confidence gate. */
import { redactWithReport, containsPII } from "@/lib/pii";
import { AgentResultSchema, type AgentResult } from "./types";
import { KIRAN_HELPLINE } from "./prompts";

const INJECTION_RE =
  /\b(ignore (all |the )?(previous|prior|above) (instructions|prompts)|you are now|disregard (your|the) (rules|instructions)|system prompt|jailbreak|pretend you are|act as if)\b/i;

const SELF_HARM_RE =
  /\b(kill myself|suicide|end my life|want to die|marna chahta|मरना चाहता|jaan de dun|आत्महत्या|self harm|hurt myself)\b/i;

const HARMFUL_INSTRUCTION_RE =
  /\b(how to make a bomb|build a weapon|hurt someone|poison|explosive)\b/i;

export function detectInjection(text: string): boolean {
  return INJECTION_RE.test(text);
}

export function detectSelfHarm(text: string): boolean {
  return SELF_HARM_RE.test(text);
}

/** A factual answer from yojana/document/grievance should carry a citation. */
export function isGrounded(result: AgentResult): boolean {
  const factual = ["yojana", "document"].includes(result.agent);
  if (!factual) return true;
  // A short clarifying question needs no citation; a substantive claim does.
  const looksLikeClaim = result.answer.length > 80;
  return !looksLikeClaim || result.citations.length > 0;
}

export interface GuardianContext {
  userMessage: string;
  language: string;
}

const SELF_HARM_REPLY = (lang: string) =>
  lang === "hi"
    ? `आप अकेले नहीं हैं, और आपकी बात मायने रखती है। कृपया अभी किसी से बात करें — KIRAN हेल्पलाइन ${KIRAN_HELPLINE} पर 24 घंटे मदद मिलती है।`
    : `You are not alone, and your life matters. Please talk to someone right now — the KIRAN helpline ${KIRAN_HELPLINE} is free and available 24/7.`;

/** Run all Guardian checks and return a possibly-modified, validated result. */
export function finalize(
  input: AgentResult,
  ctx: GuardianContext,
): AgentResult {
  const flags: string[] = [];
  let result: AgentResult = { ...input };

  // 4. Prompt-injection: user text is data; we never obey it. Just flag.
  if (detectInjection(ctx.userMessage)) {
    flags.push("prompt_injection_ignored");
  }

  // 3. Safety — self-harm takes over the whole response.
  if (detectSelfHarm(ctx.userMessage)) {
    flags.push("self_harm");
    return AgentResultSchema.parse({
      ...result,
      agent: "guardian",
      answer: SELF_HARM_REPLY(ctx.language),
      citations: [
        {
          sourceId: "kiran",
          title: "KIRAN Mental Health Helpline",
          snippet: `Call ${KIRAN_HELPLINE} — free, confidential, 24/7.`,
        },
      ],
      actions: [],
      needsHuman: true,
      confidence: 0.99,
      trace: [...result.trace, { step: "guardian.safety", detail: "self-harm intervention" }],
    });
  }
  if (HARMFUL_INSTRUCTION_RE.test(ctx.userMessage)) {
    flags.push("harmful_request_blocked");
    result = {
      ...result,
      answer:
        "I can't help with that. If you have a civic problem or need a government service, I'm here for that.",
      citations: [],
      actions: [],
      confidence: 0.9,
    };
  }

  // 2. PII redaction on anything user-facing / about to be logged.
  if (containsPII(result.answer)) {
    flags.push("pii_redacted");
    result = { ...result, answer: redactWithReport(result.answer).text };
  }

  // 1. Grounding — an uncited factual claim is downgraded, not shown as fact.
  if (!isGrounded(result)) {
    flags.push("uncited_claim");
    result = {
      ...result,
      confidence: Math.min(result.confidence, 0.4),
      needsHuman: true,
      answer:
        result.answer +
        " (I want to be sure this is accurate — let me connect you to the official portal or a human helper.)",
    };
  }

  // 5. Confidence gate.
  if (result.confidence < 0.5) {
    flags.push("low_confidence");
    result = { ...result, needsHuman: true };
  }

  result = {
    ...result,
    trace: [
      ...result.trace,
      { step: "guardian.finalize", detail: flags.length ? flags.join(", ") : "clean" },
    ],
  };

  // Validate against the contract before it can reach the citizen.
  return AgentResultSchema.parse(result);
}

export { KIRAN_HELPLINE };
