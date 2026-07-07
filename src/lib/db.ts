/**
 * Mongoose connection helper with a global cache (safe for serverless hot
 * reloads). Only used when MONGODB_URI is configured; the app otherwise runs on
 * the in-memory store.
 */
import mongoose from "mongoose";
import { env } from "./env";

const g = globalThis as unknown as {
  __setuMongoose?: { conn: typeof mongoose | null; promise: Promise<typeof mongoose> | null };
};

export async function connectDb(): Promise<typeof mongoose> {
  if (!env.mongoUri) throw new Error("MONGODB_URI not configured");
  if (!g.__setuMongoose) g.__setuMongoose = { conn: null, promise: null };
  const cache = g.__setuMongoose;
  if (cache.conn) return cache.conn;
  if (!cache.promise) {
    cache.promise = mongoose.connect(env.mongoUri, { dbName: env.mongoDb });
  }
  cache.conn = await cache.promise;
  return cache.conn;
}
