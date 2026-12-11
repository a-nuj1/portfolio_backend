// Vercel serverless entry point. Local development uses src/server.ts instead.
// It imports the compiled output, so `npm run build` (tsc) must run first (vercel.json does this).
import { createApp } from "../dist/app.js";
import { connectDb } from "../dist/db.js";

const app = createApp(process.env.CLIENT_ORIGIN ?? "http://localhost:3000");

export default async function handler(req, res) {
  let dbFailed = false;
  try {
    await connectDb();
  } catch (err) {
    dbFailed = true;
    console.error("MongoDB connection failed:", err);
  }
  // /health still answers (and reports db: false) so a broken database is easy to diagnose.
  if (dbFailed && !String(req.url).startsWith("/health")) {
    res.statusCode = 503;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ error: "Service temporarily unavailable. Please try again." }));
    return;
  }
  return app(req, res);
}
