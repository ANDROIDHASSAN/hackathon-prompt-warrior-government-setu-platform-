/**
 * One-time ingest: embed the scheme/service corpus and upsert into MongoDB Atlas
 * (spec §10.2). Safe no-op with a helpful message when MONGODB_URI is unset —
 * the app runs on the in-memory corpus without it.
 *
 * Run:  npm run ingest   (loads .env via node --env-file-if-exists)
 */
import { env } from "../src/lib/env";
import { getSchemes, getServices } from "../src/lib/corpus";
import { embed } from "../src/lib/embeddings";

async function main() {
  const schemes = getSchemes();
  const services = getServices();
  console.log(`Corpus loaded: ${schemes.length} schemes, ${services.length} services.`);

  if (!env.mongoUri) {
    console.log(
      "\nMONGODB_URI is not set — nothing to upsert. The app already serves this\n" +
        "corpus from the in-memory store. Add MONGODB_URI in .env to persist to Atlas,\n" +
        "then create a vector index named '" +
        env.atlasVectorIndex +
        "' over the 'embedding' field (256 dims, cosine).",
    );
    return;
  }

  const { connectDb } = await import("../src/lib/db");
  const { SchemeModel, ServiceModel } = await import("../src/models");
  await connectDb();

  for (const s of schemes) {
    const embedding = await embed(`${s.name} ${s.summary} ${s.benefits} ${s.category}`);
    const { embedding: _drop, ...rest } = s;
    await SchemeModel.updateOne(
      { schemeId: s.schemeId },
      { $set: { ...rest, embedding } },
      { upsert: true },
    );
  }
  for (const svc of services) {
    await ServiceModel.updateOne({ serviceId: svc.serviceId }, { $set: svc }, { upsert: true });
  }

  console.log(`Upserted ${schemes.length} schemes and ${services.length} services to Atlas.`);
  console.log(
    `Remember to create the Atlas Vector Search index '${env.atlasVectorIndex}' over 'embedding' (256 dims, cosine).`,
  );
  process.exit(0);
}

main().catch((e) => {
  console.error("ingest failed:", e);
  process.exit(1);
});
