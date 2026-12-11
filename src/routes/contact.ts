import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import { Contact } from "../models/Contact.js";
import { mailConfigFromEnv, sendContactEmail } from "../mailer.js";

export const contactSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(120),
  message: z.string().trim().min(10).max(2000),
  // Honeypot: real users never see or fill it. Deliberately NOT named like a real field (website, url, email...):
  // autofill and password-manager extensions fill those, which would silently drop genuine messages.
  hp_ref: z.string().optional(),
});

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many messages. Please try again later." },
});

export const contactRouter = Router();

contactRouter.post("/", limiter, async (req, res, next) => {
  try {
    const parsed = contactSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Please check your name, email and message." });
      return;
    }
    const { hp_ref: honeypot, ...data } = parsed.data;
    if (honeypot) {
      console.warn(`Contact honeypot triggered, message dropped (ip ${req.ip}, name "${data.name}")`);
      res.status(201).json({ ok: true }); // look successful to bots, but save and send nothing
      return;
    }
    await Contact.create({ ...data, ip: req.ip });

    // The message is already saved; an email failure must never lose the lead or fail the visitor.
    // Awaited (not fire-and-forget): serverless hosts like Vercel freeze the function once the response is sent,
    // which would silently drop an email that was still sending.
    const mail = mailConfigFromEnv();
    if (mail) {
      try {
        await sendContactEmail(mail, data);
      } catch (err) {
        console.error("Contact email failed:", err);
      }
    } else {
      console.warn("SMTP_USER / SMTP_APP_PASSWORD not set: contact email skipped");
    }
    res.status(201).json({ ok: true });
  } catch (err) {
    next(err);
  }
});
