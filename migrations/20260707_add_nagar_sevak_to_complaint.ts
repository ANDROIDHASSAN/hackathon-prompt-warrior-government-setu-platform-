// Schema change migration: Add Nagar Sevak attributes to Complaint model schema
import { connectDb } from "../src/lib/db";

async function up() {
  await connectDb();
  console.log("Database schema updated with Nagar Sevak fields in mongoose Complaint model.");
  process.exit(0);
}

up().catch((e) => {
  console.error("Migration failed:", e);
  process.exit(1);
});
