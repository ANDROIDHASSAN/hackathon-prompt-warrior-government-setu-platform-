/**
 * Seed demo complaints so the officer dashboard has data on a fresh Atlas
 * database. No-op (with guidance) when MONGODB_URI is unset — the in-memory
 * store is populated live as complaints are filed through the app.
 *
 * Run:  npm run seed
 */
import { env } from "../src/lib/env";
import { categorizeAndRoute, slaFor } from "../src/lib/routing";
import { makeTrackingId } from "../src/lib/utils";
import { redactPII } from "../src/lib/pii";

const DEMO = [
  "There is no water supply in our lane for three days.",
  "A large pothole on the main road is causing accidents.",
  "The street light near the school has been off for a week.",
  "Garbage has not been collected in our colony.",
];

async function main() {
  if (!env.mongoUri) {
    console.log(
      "MONGODB_URI is not set — skipping seed. File complaints through the app to\n" +
        "populate the in-memory store, or set MONGODB_URI to persist demo data to Atlas.",
    );
    return;
  }

  const { connectDb } = await import("../src/lib/db");
  const { ComplaintModel } = await import("../src/models");
  await connectDb();

  let seq = 900;
  for (const text of DEMO) {
    const routing = categorizeAndRoute(text);
    seq += 1;
    await ComplaintModel.updateOne(
      { trackingId: makeTrackingId(seq) },
      {
        $set: {
          trackingId: makeTrackingId(seq),
          rawText: redactPII(text),
          department: routing.department,
          category: routing.category,
          priority: routing.priority,
          status: "filed",
          slaDueAt: new Date(Date.now() + slaFor(routing.departmentId) * 86_400_000),
          timeline: [{ status: "filed", note: "Seeded demo complaint.", at: new Date() }],
          language: "en",
        },
      },
      { upsert: true },
    );
  }
  console.log(`Seeded ${DEMO.length} demo complaints.`);
  process.exit(0);
}

main().catch((e) => {
  console.error("seed failed:", e);
  process.exit(1);
});
