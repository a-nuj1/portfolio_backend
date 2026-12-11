import mongoose from "mongoose";

let connecting: Promise<typeof mongoose> | null = null;

/**
 * Connects once and reuses the connection. Serverless platforms (Vercel) keep a warm instance between
 * requests, so caching the promise avoids reconnecting on every call; a failed attempt is not cached.
 */
export function connectDb(uri: string | undefined = process.env.MONGODB_URI): Promise<typeof mongoose> {
  if (!uri) return Promise.reject(new Error("MONGODB_URI is not set"));
  connecting ??= mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 }).catch((err: unknown) => {
    connecting = null;
    throw err;
  });
  return connecting;
}

export const isDbConnected = (): boolean => mongoose.connection.readyState === 1;
