/** Yojana agent — scheme discovery + deterministic eligibility (spec §6.2). */
import { searchSchemes } from "@/lib/vectorSearch";
import { checkEligibility, fitScore } from "@/lib/eligibility";
import { phraseAnswer } from "@/lib/groq";
import type { UserProfile } from "@/lib/types";
import { type AgentResult, type AgentInput } from "./types";

export interface SchemeRecommendation {
  id: string;
  name: string;
  fitScore: number;
  eligible: boolean;
  reasons: string[];
  benefits: string;
  applyUrl: string;
}

export async function runYojana(input: AgentInput): Promise<AgentResult> {
  const profile: UserProfile = input.profile ?? {};
  const hits = await searchSchemes(input.message, {}, 6);

  const ranked = hits
    .map((h) => {
      const elig = checkEligibility(h.scheme, profile);
      return {
        hit: h,
        elig,
        score: fitScore(elig) * 0.7 + h.score * 0.3,
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  const recommendations: SchemeRecommendation[] = ranked.map((r) => ({
    id: r.hit.scheme.schemeId,
    name: r.hit.scheme.name,
    fitScore: Number(r.score.toFixed(2)),
    eligible: r.elig.eligible,
    reasons: r.elig.reasons,
    benefits: r.hit.scheme.benefits,
    applyUrl: r.hit.scheme.applyUrl,
  }));

  const citations = ranked.map((r) => ({
    sourceId: r.hit.scheme.schemeId,
    title: r.hit.scheme.name,
    url: r.hit.scheme.sourceUrl,
    snippet: r.hit.scheme.summary.slice(0, 380),
  }));

  const top = ranked[0];
  let grounded: string;
  if (!top) {
    grounded =
      "I couldn't find a matching scheme for that yet. Could you tell me a bit more — for example, is this about housing, farming, a pension, or education?";
  } else {
    const eligibleOnes = recommendations.filter((r) => r.eligible);
    const lead = top.hit.scheme;
    grounded =
      `Based on what you told me, ${lead.name} looks like a strong fit: ${lead.benefits} ` +
      (eligibleOnes.length > 0
        ? `You appear eligible — ${eligibleOnes[0]!.reasons[0]} `
        : `To confirm eligibility I may need a little more about your profile. `) +
      `Would you like the list of documents to apply?`;
  }

  const answer = await phraseAnswer({ grounded, language: input.language });

  return {
    agent: "yojana",
    answer,
    citations,
    actions: [{ type: "recommend_scheme", payload: { schemes: recommendations } }],
    language: input.language,
    confidence: top ? 0.85 : 0.45,
    needsHuman: !top,
    trace: [
      { step: "search_schemes", detail: `retrieved ${hits.length} candidate schemes` },
      { step: "check_eligibility", detail: `ranked ${ranked.length}, deterministic rules` },
    ],
  };
}
