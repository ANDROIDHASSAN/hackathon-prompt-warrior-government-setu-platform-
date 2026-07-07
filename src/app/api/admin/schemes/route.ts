import { writeFileSync, existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { readSessionFromRequest } from "@/lib/auth";
import { errorJson, json, handleRouteError, guardPost } from "@/lib/http";
import { SchemeSchema } from "@/lib/types";
import { invalidateSchemeCache } from "@/lib/corpus";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const session = readSessionFromRequest(req);
  if (!session || session.role !== "super-admin") {
    return errorJson("forbidden", 403);
  }

  // Parse and validate the scheme against SchemeSchema
  const guard = await guardPost(req, SchemeSchema, { tag: "admin-scheme-create", limit: 20 });
  if (!guard.ok) return guard.res;

  try {
    const scheme = guard.data;
    const dir = join(process.cwd(), "data", "schemes");
    if (!existsSync(dir)) {
      mkdirSync(dir, { recursive: true });
    }

    const filePath = join(dir, `${scheme.schemeId}.json`);
    writeFileSync(filePath, JSON.stringify(scheme, null, 2), "utf8");

    // Invalidate in-memory scheme cache so that the new scheme immediately loads
    invalidateSchemeCache();

    return json({ ok: true, scheme }, 201);
  } catch (e) {
    return handleRouteError(e);
  }
}
