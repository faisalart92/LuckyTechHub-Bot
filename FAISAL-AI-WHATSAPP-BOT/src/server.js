import "dotenv/config";
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { getBotStatus, getQrDataUrl, requestPairingCode, startBot, stopBot } from "./bot.js";

const app = express();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const port = Number(process.env.PORT || 3000);
const adminPassword = process.env.ADMIN_PASSWORD || "";

app.disable("x-powered-by");
app.use(express.json({ limit: "32kb" }));
app.use(express.static(path.join(root, "public")));

function requireAdmin(req, res, next) {
  const token = req.headers.authorization?.replace(/^Bearer\\s+/i, "");
  if (!adminPassword || token !== adminPassword) return res.status(401).json({ error: "Admin login required." });
  next();
}

app.get("/api/health", (_req, res) => res.json({ ok: true, name: process.env.BOT_NAME || "FAISAL AI WHATSAPP BOT" }));
app.post("/api/login", (req, res) => {
  if (!adminPassword) return res.status(503).json({ error: "Set ADMIN_PASSWORD in .env first." });
  if (req.body?.password !== adminPassword) return res.status(401).json({ error: "Incorrect password." });
  res.json({ ok: true, token: adminPassword });
});
app.get("/api/status", requireAdmin, (_req, res) => res.json(getBotStatus()));
app.get("/api/qr", requireAdmin, (_req, res) => res.json({ qr: getQrDataUrl() }));
app.post("/api/start", requireAdmin, async (_req, res) => {
  try { res.json(await startBot()); }
  catch (e) { res.status(500).json({ error: e.message }); }
});
app.post("/api/pair-code", requireAdmin, async (req, res) => {
  try {
    const code = await requestPairingCode(req.body?.phone);
    res.json({ code });
  } catch (e) { res.status(400).json({ error: e.message }); }
});
app.post("/api/stop", requireAdmin, async (_req, res) => res.json(await stopBot()));

app.listen(port, "0.0.0.0", () => {
  console.log(`FAISAL AI WHATSAPP BOT dashboard listening on port ${port}`);
  if (!adminPassword) console.warn("Set ADMIN_PASSWORD in .env before using the dashboard.");
});
