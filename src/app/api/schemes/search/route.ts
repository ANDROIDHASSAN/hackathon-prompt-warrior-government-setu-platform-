import { z } from "zod";
import { guardPost, json, handleRouteError } from "@/lib/http";
import { searchSchemes } from "@/lib/vectorSearch";
import { checkEligibility, fitScore } from "@/lib/eligibility";
import { getSchemeById } from "@/lib/corpus";
import { UserProfileSchema } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SearchInput = z.object({
  query: z.string().min(1).max(500),
  filters: z.object({ state: z.string().optional(), category: z.string().optional() }).optional(),
  profile: UserProfileSchema.optional(),
});

export async function POST(req: Request) {
  const guard = await guardPost(req, SearchInput, { tag: "schemes", limit: 40 });
  if (!guard.ok) return guard.res;
  try {
    const hits = await searchSchemes(guard.data.query, guard.data.filters ?? {}, 6);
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
