import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

// In-memory stand-in for the collection: a Set of visitor hashes.
const store = new Set<string>();
vi.mock("./models/Like.js", () => ({
  Like: {
    countDocuments: vi.fn(async () => store.size),
    exists: vi.fn(async (q: { visitorHash: string }) => (store.has(q.visitorHash) ? { _id: "x" } : null)),
    updateOne: vi.fn(async (q: { visitorHash: string }) => { store.add(q.visitorHash); }),
    deleteOne: vi.fn(async (q: { visitorHash: string }) => { store.delete(q.visitorHash); }),
  },
}));
const { createApp } = await import("./app.js");
const app = createApp("http://localhost:3000");

const A = "3f8a1b1e-5c1d-4f0a-9a3e-1a2b3c4d5e6f";
const B = "9b2c7d44-0e6a-4c55-8d1f-aa11bb22cc33";

beforeEach(() => { store.clear(); process.env.LIKES_BASE = "0"; });

describe("/api/likes", () => {
  it("starts at zero and reports not liked", async () => {
    const res = await request(app).get("/api/likes").set("X-Visitor-Id", A);
    expect(res.body).toEqual({ count: 0, liked: false });
    expect(res.headers["cache-control"]).toContain("no-store");
  });

  it("like increases the count by one and marks the visitor as liked", async () => {
    const res = await request(app).put("/api/likes").set("X-Visitor-Id", A);
    expect(res.body).toEqual({ count: 1, liked: true });
    const after = await request(app).get("/api/likes").set("X-Visitor-Id", A);
    expect(after.body).toEqual({ count: 1, liked: true });
  });

  it("liking twice from the same visitor still counts once", async () => {
    await request(app).put("/api/likes").set("X-Visitor-Id", A);
    const res = await request(app).put("/api/likes").set("X-Visitor-Id", A);
    expect(res.body.count).toBe(1);
  });

  it("two different visitors add up, and another visitor is not shown as liked", async () => {
    await request(app).put("/api/likes").set("X-Visitor-Id", A);
    await request(app).put("/api/likes").set("X-Visitor-Id", B);
    const asA = await request(app).get("/api/likes").set("X-Visitor-Id", A);
    const anon = await request(app).get("/api/likes");
    expect(asA.body).toEqual({ count: 2, liked: true });
    expect(anon.body).toEqual({ count: 2, liked: false });
  });

  it("unlike removes only that visitor's like", async () => {
    await request(app).put("/api/likes").set("X-Visitor-Id", A);
    await request(app).put("/api/likes").set("X-Visitor-Id", B);
    const res = await request(app).delete("/api/likes").set("X-Visitor-Id", A);
    expect(res.body).toEqual({ count: 1, liked: false });
    const asB = await request(app).get("/api/likes").set("X-Visitor-Id", B);
    expect(asB.body).toEqual({ count: 1, liked: true });
  });

  it("unlike by someone who never liked changes nothing", async () => {
    await request(app).put("/api/likes").set("X-Visitor-Id", A);
    const res = await request(app).delete("/api/likes").set("X-Visitor-Id", B);
    expect(res.body).toEqual({ count: 1, liked: false });
  });

  it("rejects a missing or malformed visitor id on like and unlike", async () => {
    expect((await request(app).put("/api/likes")).status).toBe(400);
    expect((await request(app).put("/api/likes").set("X-Visitor-Id", "not-a-uuid")).status).toBe(400);
    expect((await request(app).delete("/api/likes")).status).toBe(400);
    expect(store.size).toBe(0);
  });

  it("stores a hash, never the raw visitor id", async () => {
    await request(app).put("/api/likes").set("X-Visitor-Id", A);
    expect([...store]).toHaveLength(1);
    expect([...store][0]).toMatch(/^[0-9a-f]{64}$/);
    expect([...store][0]).not.toContain(A);
  });

  it("allows the custom header through CORS preflight for PUT", async () => {
    const res = await request(app).options("/api/likes").set("Origin", "http://localhost:3000")
      .set("Access-Control-Request-Method", "PUT").set("Access-Control-Request-Headers", "x-visitor-id");
    expect(res.headers["access-control-allow-headers"]).toMatch(/x-visitor-id/i);
    expect(res.headers["access-control-allow-methods"]).toMatch(/PUT/);
  });

  it("starts from LIKES_BASE and adds real likes on top; unlike never goes below the base", async () => {
    process.env.LIKES_BASE = "6";
    expect((await request(app).get("/api/likes")).body.count).toBe(6);
    expect((await request(app).put("/api/likes").set("X-Visitor-Id", A)).body.count).toBe(7);
    expect((await request(app).delete("/api/likes").set("X-Visitor-Id", A)).body.count).toBe(6);
    expect((await request(app).delete("/api/likes").set("X-Visitor-Id", B)).body.count).toBe(6);
  });

  it("defaults to a base of 6 when LIKES_BASE is not set", async () => {
    delete process.env.LIKES_BASE;
    expect((await request(app).get("/api/likes")).body.count).toBe(6);
  });
});
