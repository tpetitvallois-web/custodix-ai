// Teste la conversation grand public en production : une question depuis la barre de l'accueil, jusqu'à la réponse.
// NODE_PATH=~/gererseul-guide/node_modules node verif-chat.js "Ta question" [nom-de-capture]
const { chromium } = require("playwright");
const BASE = "https://aucteva.pages.dev";
const Q = process.argv[2] || "Est-ce que Claude utilise mes données pour de la publicité ?";
const SHOT = process.argv[3] || "chat";
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
  const errors = []; p.on("pageerror", (e) => errors.push(e.message));
  await p.addInitScript(() => { try { localStorage.setItem("aucteva.lang", "fr"); } catch {} });
  await p.goto(BASE + "/", { waitUntil: "networkidle" });
  await p.fill("#pa-i", Q); await p.press("#pa-i", "Enter");
  await p.waitForURL(/\/chat\/CV-/, { timeout: 60000 });
  console.log("conversation:", new URL(p.url()).pathname);
  const t0 = Date.now();
  await p.waitForSelector(".cmsg--bot .cmsg__b:not(.cmsg__wait)", { timeout: 240000 });
  console.log("réponse en", Math.round((Date.now() - t0) / 1000), "s");
  console.log("docs joints:", await p.$$eval(".cmsg--user .cmsg__docs span", (s) => s.map((x) => x.textContent)));
  console.log("réponse:", (await p.$$eval(".cmsg--bot .cmsg__b > p", (s) => s.map((x) => x.textContent).join(" "))).slice(0, 700));
  console.log("citations vérifiées:", await p.$$eval(".cmsg__q", (q) => q.length));
  await p.screenshot({ path: `shots/${SHOT}.png`, fullPage: true });
  console.log("erreurs:", errors.length ? errors : "aucune");
  await b.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
