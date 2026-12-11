import cors from "cors";
import express, { type ErrorRequestHandler } from "express";
import helmet from "helmet";
import { isDbConnected } from "./db.js";
import { contactRouter } from "./routes/contact.js";
import { likesRouter } from "./routes/likes.js";
import { resumeRouter } from "./routes/resume.js";

export function createApp(clientOrigin: string) {
  const app = express();
  app.set("trust proxy", 1);
  app.use(helmet());
  app.use(cors({ origin: clientOrigin, methods: ["GET", "POST", "PUT", "DELETE"], allowedHeaders: ["Content-Type", "X-Visitor-Id"] }));
  app.use(express.json({ limit: "10kb" }));

  app.get("/", (_req, res) => { res.json({ service: "portfolio-api", status: "running", health: "/health" }); });
  app.get("/health", (_req, res) => { res.json({ ok: true, db: isDbConnected() ? "connected" : "disconnected" }); });
  app.use("/api/contact", contactRouter);
  app.use("/api/resume", resumeRouter);
  app.use("/api/likes", likesRouter);

  const onError: ErrorRequestHandler = (err, _req, res, _next) => {
    console.error(err);
    res.status(500).json({ error: "Something went wrong. Please try again." });
  };
  app.use(onError);
  return app;
}
