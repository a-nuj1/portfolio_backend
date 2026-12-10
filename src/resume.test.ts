import request from "supertest";
import { describe, expect, it, vi } from "vitest";

const findOne = vi.fn();
vi.mock("./models/Resume.js", () => ({
  Resume: { findOne: () => ({ sort: () => ({ lean: () => findOne() }) }) },
}));
const { createApp } = await import("./app.js");
const app = createApp("http://localhost:3000");

describe("GET /api/resume", () => {
  it("returns the stored resume url with a short cache header", async () => {
    findOne.mockResolvedValueOnce({ url: "https://drive.google.com/file/d/abc/view" });
    const res = await request(app).get("/api/resume");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ url: "https://drive.google.com/file/d/abc/view" });
    expect(res.headers["cache-control"]).toContain("max-age=60");
  });
  it("returns 404 when no resume link has been saved", async () => {
    findOne.mockResolvedValueOnce(null);
    const res = await request(app).get("/api/resume");
    expect(res.status).toBe(404);
  });
  it("returns 500 with a safe message when the database fails", async () => {
    findOne.mockRejectedValueOnce(new Error("db down"));
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const res = await request(app).get("/api/resume");
    expect(res.status).toBe(500);
    expect(JSON.stringify(res.body)).not.toContain("db down");
    spy.mockRestore();
  });
});
