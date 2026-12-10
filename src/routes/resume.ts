import { Router } from "express";
import { Resume } from "../models/Resume.js";

export const resumeRouter = Router();

resumeRouter.get("/", async (_req, res, next) => {
  try {
    const doc = await Resume.findOne().sort({ updatedAt: -1 }).lean();
    if (!doc) {
      res.status(404).json({ error: "Resume link not set." });
      return;
    }
    res.set("Cache-Control", "public, max-age=60");
    res.json({ url: doc.url });
  } catch (err) {
    next(err);
  }
});
