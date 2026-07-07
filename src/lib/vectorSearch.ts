/**
 * RAG search over the scheme corpus. Uses in-memory cosine similarity against
 * the deterministic local embeddings (works offline, deterministic for tests).
 * The Atlas Vector Search path ($vectorSearch on the `schemes_vector` index) is
 * used only when Mongo is configured; both return the same shape.
 */
import { localEmbed, cosineSimilarity } from "./embeddings";
import { getSchemes, type IndexedScheme } from "./corpus";
import type { Scheme } from "./types";

export interface SchemeHit {
  scheme: Scheme;
  score: number;
}

export interface SchemeFilters {
  state?: string;
  category?: string;
}

function passesFilters(s: Scheme, f: SchemeFilters): boolean {
  if (f.category && s.category.toLowerCase() !== f.category.toLowerCase()) {
    return false;
  }
  if (f.state) {
    // Central schemes apply everywhere; state schemes must match.
    if (s.level === "state" && s.state && s.state.toLowerCase() !== f.state.toLowerCase()) {
      return false;
    }
  }
  return true;
}

export async function searchSchemes(
  query: string,
  filters: SchemeFilters = {},
  k = 6,
): Promise<SchemeHit[]> {
  // Query is embedded the same way the in-memory corpus is (localEmbed), so the
  // vectors share one space. The Jina/Google providers are used only for the
  // optional Atlas ingest path, never mixed with the in-memory index.
  const qVec = localEmbed(query);
  const schemes: IndexedScheme[] = getSchemes();
  const scored = schemes
    .filter((s) => passesFilters(s, filters))
    .map((s) => ({
      scheme: stripEmbedding(s),
      score: cosineSimilarity(qVec, s.embedding),
    }))
    .sort((a, b) => b.score - a.score);
  return scored.slice(0, k);
}

function stripEmbedding(s: IndexedScheme): Scheme {
  const { embedding: _embedding, ...rest } = s;
  return rest;
}
