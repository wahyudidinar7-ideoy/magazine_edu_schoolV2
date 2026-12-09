import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";
import {
  handleAiPlanPages,
  handleAiWrite,
  handleGasProxy,
  handleHealth,
} from "./api/_lib/handlers";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "15mb" }));

  // Health & AI availability check (never returns key, only boolean availability)
  app.get("/api/health", (req, res) => {
    handleHealth(req, res);
  });

  // Server-side Gemini AI Content Writer endpoint
  app.post("/api/ai/write", (req, res) => {
    handleAiWrite(req, res);
  });

  // Server-side Gemini AI Page Planner endpoint
  app.post("/api/ai/plan-pages", (req, res) => {
    handleAiPlanPages(req, res);
  });

  // Optional proxy to user's deployed Google Apps Script Web App to avoid browser CORS edge cases if needed
  app.post("/api/gas-proxy", (req, res) => {
    handleGasProxy(req, res);
  });

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`MAGAZINE EDU SCHOOL Studio running at http://localhost:${PORT}`);
  });
}

startServer();
