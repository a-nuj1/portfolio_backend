import request from "supertest";
import { describe, expect, it, vi } from "vitest";

const isDbConnected = vi.fn();
vi.mock("./db.js", () => ({ isDbConnected: () => isDbConnected() }));
const { createApp } = await import("./app.js");
const app = createApp("http://localhost:3000");

describe("GET /health", () => {
  it("reports the database as connected", async () => {
    isDbConnected.mockReturnValue(true);
    const res = await request(app).get("/health");
    expect(res.body).toEqual({ ok: true, db: "connected" });
  });
  it("reports the database as disconnected instead of failing", async () => {
    isDbConnected.mockReturnValue(false);
    const res = await request(app).get("/health");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true, db: "disconnected" });
  });
});
