# FAISAL AI WHATSAPP BOT

A single Node.js project intended for Android (where a compatible Node.js runtime is available) and persistent online Node.js hosting.

## Current starter features
- Admin-protected web dashboard
- Start/stop WhatsApp connection
- QR login display
- Pairing-code request
- Persistent multi-file session in .auth (never commit or share it)
- Basic .ping and .menu commands

## Requirements
- Node.js 20 or newer
- A persistent filesystem for the .auth session
- A persistent Node.js host for 24/7 operation

## Setup
1. Copy `.env.example` to `.env`.
2. Set a long unique `ADMIN_PASSWORD`.
3. Run `npm install`.
4. Run `npm start`.
5. Open `http://localhost:3000`, log in, then start the bot.
6. Scan the QR or request a pairing code using your phone number with country code.

## Android
Acode is a code editor, not a background server. Use a Node.js runtime/environment that supports the dependencies and keep its process alive; Android battery management may stop background work. Do not expect reliable 24/7 operation from a phone.

## Online hosting
Deploy as a persistent Node.js service with a writable persistent disk/volume. Static PHP shared hosting such as InfinityFree is not suitable for running this Baileys Node.js process.

## Environment
See `.env.example`. Never put real keys or passwords in GitHub. The `.auth/` folder contains account credentials and is excluded by .gitignore.

## Important
This is an unofficial WhatsApp Web automation project using Baileys, not the official WhatsApp Business Platform. WhatsApp may restrict accounts that use unofficial automation. Use only for opted-in, legitimate conversations. No unsolicited bulk messages, spam, or evasion.
