import { z } from "zod";
import { guardPost, json, handleRouteError } from "@/lib/http";
import { searchSchemes, type SchemeHit } from "@/lib/vectorSearch";
import { checkEligibility, fitScore } from "@/lib/eligibility";
import { getSchemeById, getSchemes } from "@/lib/corpus";
import { UserProfileSchema } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SearchInput = z.object({
  query: z.string().max(500).default(""),
  filters: z.object({ state: z.string().optional(), category: z.string().optional() }).optional(),
  profile: UserProfileSchema.optional(),
});

export async function POST(req: Request) {
  const guard = await guardPost(req, SearchInput, { tag: "schemes", limit: 40 });
  if (!guard.ok) return guard.res;
  try {
    const q = guard.data.query.trim();
    // Empty query → return the full catalogue (a browsable list view).
    const hits: SchemeHit[] = q
      ? await searchSchemes(q, guard.data.filters ?? {}, 8)
      : getSchemes()
          .map(({ embedding: _e, ...scheme }) => ({ scheme, score: 0 }))
          .sort((a, b) => a.scheme.name.localeCompare(b.scheme.name));
    const profile = guard.data.profile ?? {};
    const results = hits.map((h) => {
      const full = getSchemeById(h.scheme.schemeId)!;
      const elig = checkEligibility(full, profile);
      return {
        scheme: h.scheme,
        score: Number(h.score.toFixed(3)),
        eligible: elig.eligible,
        reasons: elig.reasons,
        unknowns: elig.unknowns,
        fitScore: Number(fitScore(elig).toFixed(2)),
      };
    });
    return json({ results });
  } catch (e) {
    return handleRouteError(e);
  }
}
