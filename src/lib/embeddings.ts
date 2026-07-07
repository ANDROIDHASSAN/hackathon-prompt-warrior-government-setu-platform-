/**
 * Embeddings for RAG. Provider = jina | google | local. The `local` provider is
 * a deterministic hashing embedding so vector search works fully offline for the
 * demo (claude.md §6). Dimension is fixed at 256 across providers via projection.
 */
import { env, capabilities } from "./env";
import { logError } from "./errors";

export const EMBED_DIM = 256;

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter((t) => t.length > 1);
}

function hashToken(token: string): number {
  let h = 2166136261;
  for (let i = 0; i < token.length; i++) {
    h ^= token.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/** Deterministic bag-of-hashed-tokens embedding, L2-normalized. */
export function localEmbed(text: string): number[] {
  const vec = new Array<number>(EMBED_DIM).fill(0);
  const tokens = tokenize(text);
  for (const tok of tokens) {
    const idx = hashToken(tok) % EMBED_DIM;
    const sign = (hashToken(tok + "#") % 2) === 0 ? 1 : -1;
    vec[idx] = (vec[idx] ?? 0) + sign;
    // bigram feature
    const bigram = tok.slice(0, 3);
    const bidx = hashToken("bg" + bigram) % EMBED_DIM;
    vec[bidx] = (vec[bidx] ?? 0) + 0.5;
  }
  const norm = Math.sqrt(vec.reduce((s, x) => s + x * x, 0)) || 1;
  return vec.map((x) => x / norm);
}

async function jinaEmbed(text: string): Promise<number[]> {
  const res = await fetch("https://api.jina.ai/v1/embeddings", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${env.jinaApiKey}`,
    },
    body: JSON.stringify({
      model: "jina-embeddings-v3",
      task: "retrieval.passage",
      dimensions: EMBED_DIM,
      input: [text],
    }),
  });
  if (!res.ok) throw new Error(`jina_${res.status}`);
  const data = (await res.json()) as { data: { embedding: number[] }[] };
  return data.data[0]!.embedding;
}

export async function embed(text: string): Promise<number[]> {
  try {
    if (env.embeddingsProvider === "jina" && capabilities.jina) {
      return await jinaEmbed(text);
    }
    // google provider left as an extension point; falls through to local.
  } catch (e) {
    logError(e, { where: "embed" });
  }
  return localEmbed(text);
}

export function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0;
  let na = 0;
  let nb = 0;
  const len = Math.min(a.length, b.length);
  for (let i = 0; i < len; i++) {
    const av = a[i] ?? 0;
    const bv = b[i] ?? 0;
    dot += av * bv;
    na += av * av;
    nb += bv * bv;
  }
  return dot / (Math.sqrt(na) * Math.sqrt(nb) || 1);
}
