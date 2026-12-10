import "dotenv/config";
import mongoose from "mongoose";
import { Resume } from "../models/Resume.js";

/** Usage: npm run seed:resume -- "https://drive.google.com/..."  (creates or updates the single resume document) */
const url = process.argv[2] ?? process.env.RESUME_URL;
const uri = process.env.MONGODB_URI;
if (!uri) throw new Error("MONGODB_URI is required (see .env.example)");
if (!url) throw new Error('Pass the resume link: npm run seed:resume -- "https://..."');

await mongoose.connect(uri);
try {
  const doc = await Resume.findOneAndUpdate({}, { url }, { upsert: true, returnDocument: "after", runValidators: true, sort: { updatedAt: -1 } });
  console.log("Resume link saved:", doc.url);
} finally {
  await mongoose.disconnect();
}
