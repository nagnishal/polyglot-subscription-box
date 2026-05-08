import app from "../artifacts/api-server/src/app";
import { connectMongo } from "../artifacts/api-server/src/lib/mongo";

// Vercel serverless function entry point
export default async function handler(req, res) {
  try {
    await connectMongo();
    return app(req, res);
  } catch (err) {
    console.error("Vercel API Error:", err);
    res.status(500).json({ error: "Internal Server Error during initialization" });
  }
}
