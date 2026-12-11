import "dotenv/config";
import { createApp } from "./app.js";
import { connectDb } from "./db.js";

const port = Number(process.env.PORT ?? 5001);
await connectDb();
createApp(process.env.CLIENT_ORIGIN ?? "http://localhost:3000").listen(port, () => {
  console.log(`API listening on :${port}`);
});
