import makeWASocket, {
  DisconnectReason,
  fetchLatestBaileysVersion,
  useMultiFileAuthState
} from "@whiskeysockets/baileys";
import P from "pino";
import QRCode from "qrcode";
import fs from "node:fs/promises";

let sock = null;
let qrDataUrl = null;
let state = "disconnected";
let lastError = "";
let connecting = false;

export function getBotStatus() {
  return { state, connected: state === "connected", hasQr: Boolean(qrDataUrl), lastError };
}
export function getQrDataUrl() { return qrDataUrl; }

async function askGemini(prompt) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return "AI is not configured yet. Add GEMINI_API_KEY to your .env file.";
  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const endpoint = "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent?key=" + encodeURIComponent(key);
  const response = await fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ contents: [{ parts: [{ text: prompt.slice(0, 5000) }] }] }) });
  if (!response.ok) throw new Error("Gemini API error: " + response.status);
  const data = await response.json();
  return data.candidates?.[0]?.content?.parts?.map(part => part.text || "").join("\\n").trim() || "I could not create a reply right now.";
}
export async function startBot() {
  if (connecting || state === "connected") return getBotStatus();
  connecting = true;
  state = "connecting";
  lastError = "";
  try {
    const { state: authState, saveCreds } = await useMultiFileAuthState(".auth");
    const { version } = await fetchLatestBaileysVersion();
    sock = makeWASocket({
      version,
      auth: authState,
      logger: P({ level: "silent" }),
      printQRInTerminal: false,
      browser: ["FAISAL AI WHATSAPP BOT", "Chrome", "1.0.0"],
      markOnlineOnConnect: false,
      syncFullHistory: false
    });
    sock.ev.on("creds.update", saveCreds);
    sock.ev.on("connection.update", async (update) => {
      if (update.qr) {
        qrDataUrl = await QRCode.toDataURL(update.qr, { width: 300, margin: 2 });
        state = "qr";
      }
      if (update.connection === "open") {
        state = "connected";
        qrDataUrl = null;
        lastError = "";
      }
      if (update.connection === "close") {
        state = "disconnected";
        qrDataUrl = null;
        const code = update.lastDisconnect?.error?.output?.statusCode;
        if (code === DisconnectReason.loggedOut) {
          lastError = "WhatsApp session logged out. Remove .auth only if you want to link again.";
          await fs.rm(".auth", { recursive: true, force: true });
        } else {
          lastError = code ? `Connection closed (code ${code}). Start again to reconnect.` : "Connection closed. Start again to reconnect.";
        }
        sock = null;
      }
    });
    sock.ev.on("messages.upsert", async ({ messages, type }) => {
      if (type !== "notify") return;
      for (const msg of messages) {
        if (!msg.message || msg.key.fromMe || msg.key.remoteJid === "status@broadcast") continue;
        const jid = msg.key.remoteJid;
        const text = msg.message.conversation
          || msg.message.extendedTextMessage?.text
          || "";
        const command = text.trim().toLowerCase();
        if (command === ".ping") {
          await sock.sendMessage(jid, { text: "🏓 FAISAL AI BOT is online!" }, { quoted: msg });
        } else if (command === ".menu") {
          await sock.sendMessage(jid, { text: "🤖 *FAISAL AI WHATSAPP BOT*\\n\\n.ping — Check bot status\\n.ai <question> — Ask AI\\n.menu — Show commands\\n\\nMore features are being added." }, { quoted: msg });
        } else if (command.startsWith(".ai ")) {
          try {
            const answer = await askGemini(text.trim().slice(4));
            await sock.sendMessage(jid, { text: answer.slice(0, 3500) }, { quoted: msg });
          } catch (error) {
            await sock.sendMessage(jid, { text: "AI request failed. Check the Gemini API key and try again." }, { quoted: msg });
            console.error("Gemini request failed:", error.message);
          }
        }
      }
    });
    return getBotStatus();
  } catch (error) {
    state = "error";
    lastError = error.message;
    throw error;
  } finally {
    connecting = false;
  }
}

export async function requestPairingCode(phoneNumber) {
  if (!sock) await startBot();
  const digits = String(phoneNumber || "").replace(/\D/g, "");
  if (digits.length < 8 || digits.length > 15) throw new Error("Enter phone number with country code, digits only.");
  if (sock?.user) throw new Error("This WhatsApp session is already connected.");
  return sock.requestPairingCode(digits);
}

export async function stopBot() {
  if (sock) {
    try { sock.end(undefined); } catch {}
    sock = null;
  }
  state = "disconnected";
  qrDataUrl = null;
  return getBotStatus();
}
