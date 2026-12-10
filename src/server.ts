import "dotenv/config";
import mongoose from "mongoose";
import { createApp } from "./app.js";

const port = Number(process.env.PORT ?? 5001);
const uri = process.env.MONGODB_URI;
if (!uri) throw new Error("MONGODB_URI is required (see .env.example)");

await mongoose.connect(uri);
createApp(process.env.CLIENT_ORIGIN ?? "http://localhost:3000").listen(port, () => {
  console.log(`API listening on :${port}`);
});
