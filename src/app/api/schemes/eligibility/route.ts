import { z } from "zod";
import { guardPost, json, errorJson, handleRouteError } from "@/lib/http";
import { checkEligibility } from "@/lib/eligibility";
import { getSchemeById } from "@/lib/corpus";
import { UserProfileSchema } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const EligibilityInput = z.object({
  schemeId: z.string().min(1),
  profile: UserProfileSchema,
});

export async function POST(req: Request) {
  const guard = await guardPost(req, EligibilityInput, { tag: "eligibility", limit: 60 });
  if (!guard.ok) return guard.res;
  try {
    const scheme = getSchemeById(guard.data.schemeId);
    if (!scheme) return errorJson("scheme_not_found", 404);
    return json({ result: checkEligibility(scheme, guard.data.profile) });
  } catch (e) {
    return handleRouteError(e);
  }
}
