import mongoose from "mongoose";

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  throw new Error(
    "Missing MONGODB_URI environment variable. Add it to .env.local"
  );
}

/**
 * Which database to use inside the cluster.
 * - Production (Vercel sets NODE_ENV=production) -> the real "ggk-main" data.
 * - Development / anything else -> an isolated "ggk-dev" test database.
 * `MONGODB_DB` overrides the default in any environment.
 */
const MONGODB_DB =
  process.env.MONGODB_DB ||
  (process.env.NODE_ENV === "production" ? "ggk-main" : "ggk-dev");

/**
 * Cache the connection across hot reloads in development and across
 * lambda invocations in production, so we never open more than one pool.
 */
interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

declare global {
  // eslint-disable-next-line no-var
  var _mongoose: MongooseCache | undefined;
}

const cached: MongooseCache = global._mongoose ?? { conn: null, promise: null };
global._mongoose = cached;

export async function dbConnect(): Promise<typeof mongoose> {
  if (cached.conn) return cached.conn;

  if (!cached.promise) {
    cached.promise = mongoose.connect(MONGODB_URI as string, {
      bufferCommands: false,
      dbName: MONGODB_DB,
    });
  }

  try {
    cached.conn = await cached.promise;
  } catch (err) {
    cached.promise = null;
    throw err;
  }

  return cached.conn;
}
