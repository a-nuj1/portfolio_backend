import { createHash } from "node:crypto";
import { Router, type Request, type Response } from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import { Like } from "../models/Like.js";

export const likesRouter = Router();

const visitorIdSchema = z.string().uuid();
const hash = (visitorId: string) => createHash("sha256").update(visitorId).digest("hex");

/** Reads the anonymous visitor ID header. Returns null when it is missing or malformed. */
function visitorHash(req: Request): string | null {
  const parsed = visitorIdSchema.safeParse(req.header("x-visitor-id"));
  return parsed.success ? hash(parsed.data) : null;
}

const mutateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "Too many likes from this network. Please try again later." },
});

/** The counter starts at this number (LIKES_BASE, default 6); real likes are added on top. */
const DEFAULT_LIKES_BASE = 6;
async function totalLikes(): Promise<number> {
  const base = Number(process.env.LIKES_BASE ?? DEFAULT_LIKES_BASE);
  return (Number.isFinite(base) && base > 0 ? Math.floor(base) : 0) + (await Like.countDocuments());
}

const noStore = (res: Response) => res.set("Cache-Control", "no-store");

// GET /api/likes -> { count, liked }  (liked is true only when a valid X-Visitor-Id has liked)
likesRouter.get("/", async (req, res, next) => {
  try {
    const h = visitorHash(req);
    const [count, existing] = await Promise.all([totalLikes(), h ? Like.exists({ visitorHash: h }) : null]);
    noStore(res).json({ count, liked: Boolean(existing) });
  } catch (err) { next(err); }
});

// PUT /api/likes -> idempotent like: liking twice still counts once
likesRouter.put("/", mutateLimiter, async (req, res, next) => {
  try {
    const h = visitorHash(req);
    if (!h) { res.status(400).json({ error: "Missing or invalid visitor id." }); return; }
    await Like.updateOne({ visitorHash: h }, { $setOnInsert: { visitorHash: h } }, { upsert: true });
    noStore(res).json({ count: await totalLikes(), liked: true });
  } catch (err) { next(err); }
});

// DELETE /api/likes -> removes only this visitor's like; a no-op if they had not liked
likesRouter.delete("/", mutateLimiter, async (req, res, next) => {
  try {
    const h = visitorHash(req);
    if (!h) { res.status(400).json({ error: "Missing or invalid visitor id." }); return; }
    await Like.deleteOne({ visitorHash: h });
    noStore(res).json({ count: await totalLikes(), liked: false });
  } catch (err) { next(err); }
});
