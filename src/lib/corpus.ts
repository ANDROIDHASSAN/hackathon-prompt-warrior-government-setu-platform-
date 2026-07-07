/**
 * Loads the scheme + service corpus from /data at runtime and validates it with
 * Zod. Cached per process. Server-only (uses fs). When Mongo is configured the
 * store layer can persist these; the in-memory corpus is always the source of
 * truth for RAG so the demo works with zero infra.
 */
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { SchemeSchema, ServiceSchema, type Scheme, type Service } from "./types";
import { localEmbed } from "./embeddings";
import { logger } from "./errors";

const DATA_DIR = join(process.cwd(), "data");

function loadJsonDir(sub: string): unknown[] {
  const dir = join(DATA_DIR, sub);
  if (!existsSync(dir)) return [];
  const out: unknown[] = [];
  for (const file of readdirSync(dir)) {
    if (!file.endsWith(".json")) continue;
    const raw = readFileSync(join(dir, file), "utf8").trim();
    if (!raw) continue; // skip empty/half-written files rather than throwing
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch (err) {
      logger.warn("corpus_json_parse_skipped", { file, sub });
      void err;
      continue;
    }
    if (Array.isArray(parsed)) out.push(...parsed);
    else out.push(parsed);
  }
  return out;
}

export interface IndexedScheme extends Scheme {
  embedding: number[];
}

let schemeCache: IndexedScheme[] | null = null;
let serviceCache: Service[] | null = null;

export function getSchemes(): IndexedScheme[] {
  if (schemeCache) return schemeCache;
  const rows = loadJsonDir("schemes");
  const valid: IndexedScheme[] = [];
  for (const row of rows) {
    const res = SchemeSchema.safeParse(row);
    if (res.success) {
      const s = res.data;
      const embedding = localEmbed(
        `${s.name} ${s.summary} ${s.benefits} ${s.category}`,
      );
      valid.push({ ...s, embedding });
    } else {
      logger.warn("scheme_parse_skipped", { issues: res.error.issues.length });
    }
  }
  schemeCache = valid;
  return valid;
}

export function getServices(): Service[] {
  if (serviceCache) return serviceCache;
  const rows = loadJsonDir("services");
  const valid: Service[] = [];
  for (const row of rows) {
    const res = ServiceSchema.safeParse(row);
    if (res.success) valid.push(res.data);
    else logger.warn("service_parse_skipped", { issues: res.error.issues.length });
  }
  serviceCache = valid;
  return valid;
}

export function getSchemeById(id: string): IndexedScheme | undefined {
  return getSchemes().find((s) => s.schemeId === id);
}

export function getServiceById(id: string): Service | undefined {
  return getServices().find((s) => s.serviceId === id);
}

/** Fuzzy service lookup by name/id for the Document agent. */
export function findService(query: string): Service | undefined {
  let q = query.toLowerCase();
  // Normalize spelling of Aadhaar
  if (q.includes("adhar")) {
    q = q.replace(/adhar/g, "aadhaar");
  }
  const services = getServices();
  return (
    services.find((s) => q.includes(s.serviceId.replace(/-/g, " "))) ??
    services.find((s) => q.includes(s.name.toLowerCase())) ??
    services.find((s) =>
      s.name
        .toLowerCase()
        .split(" ")
        .some((w) => w.length > 4 && q.includes(w)),
    )
  );
}

export function invalidateSchemeCache() {
  schemeCache = null;
}

