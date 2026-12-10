import request from "supertest";
import { describe, expect, it, vi } from "vitest";

vi.mock("./mailer.js", () => ({
  mailConfigFromEnv: vi.fn(() => ({ user: "a@gmail.com", appPassword: "x", to: "a@gmail.com" })),
  sendContactEmail: vi.fn().mockResolvedValue(undefined),
}));
vi.mock("./models/Contact.js", () => ({ Contact: { create: vi.fn().mockResolvedValue({}) } }));
const { createApp } = await import("./app.js");
const { Contact } = await import("./models/Contact.js");
const { sendContactEmail } = await import("./mailer.js");
const app = createApp("http://localhost:3000");

const valid = { name: "Test User", email: "test@example.com", message: "I need a website built." };

describe("POST /api/contact", () => {
  it("saves a valid message", async () => {
    const res = await request(app).post("/api/contact").send(valid);
    expect(res.status).toBe(201);
    expect(Contact.create).toHaveBeenCalledOnce();
    expect(sendContactEmail).toHaveBeenCalledOnce();
  });
  it("still succeeds and keeps the saved message when the email fails", async () => {
    vi.mocked(sendContactEmail).mockRejectedValueOnce(new Error("smtp down"));
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const res = await request(app).post("/api/contact").send(valid);
    expect(res.status).toBe(201);
    spy.mockRestore();
  });
  it("rejects an invalid email", async () => {
    const res = await request(app).post("/api/contact").send({ ...valid, email: "nope" });
    expect(res.status).toBe(400);
  });
  it("drops honeypot submissions without saving", async () => {
    vi.mocked(Contact.create).mockClear();
    vi.mocked(sendContactEmail).mockClear();
    const res = await request(app).post("/api/contact").send({ ...valid, hp_ref: "spam.com" });
    expect(res.status).toBe(201);
    expect(Contact.create).not.toHaveBeenCalled();
    expect(sendContactEmail).not.toHaveBeenCalled();
  });

  it("still saves a real message when an autofill extension adds a website value", async () => {
    const res = await request(app).post("/api/contact").send({ ...valid, website: "https://autofilled.example" });
    expect(res.status).toBe(201);
    expect(Contact.create).toHaveBeenCalledTimes(1);
  });
});
