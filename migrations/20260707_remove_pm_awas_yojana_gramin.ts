import { connectDb } from "../src/lib/db";
import { SchemeModel } from "../src/models";

async function up() {
  await connectDb();
  const res = await SchemeModel.deleteOne({ schemeId: "pm-awas-yojana-gramin" });
  console.log(`Deleted ${res.deletedCount} scheme(s) with schemeId 'pm-awas-yojana-gramin'.`);
  process.exit(0);
}

up().catch((e) => {
  console.error("Migration failed:", e);
  process.exit(1);
});
