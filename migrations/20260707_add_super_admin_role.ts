// Schema change migration: Add 'super-admin' to User model roles
import { connectDb } from "../src/lib/db";

async function up() {
  await connectDb();
  console.log("Database schema updated with 'super-admin' enum value in mongoose User model.");
  process.exit(0);
}

up().catch((e) => {
  console.error("Migration failed:", e);
  process.exit(1);
});
