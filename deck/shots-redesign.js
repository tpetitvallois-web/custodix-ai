// Captures pour la refonte sombre du deck Sopra (décembre 2026) : vraie conversation, accueil, bibliothèque, Pro.
// NODE_PATH=~/gererseul-guide/node_modules node shots-redesign.js
const { chromium } = require("playwright");
const URL = "https://aucteva.pages.dev";
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
  await p.addInitScript(() => { try { localStorage.setItem("aucteva.lang", "en"); } catch {} });
  const go = async (path, wait = 2500) => { await p.goto(URL + path, { waitUntil: "networkidle" }); await p.waitForTimeout(wait); };

  // 1. Une vraie question posée dans le chat, puis la réponse avec sa citation.
  await go("/", 3000);
  const input = p.locator("form textarea").first();
  await input.click();
  await input.type("Does ChatGPT use my conversations to train its AI?", { delay: 8 });
  await p.keyboard.press("Enter");
  await p.waitForURL(/\/chat\//, { timeout: 30000 });
  console.log("chat:", p.url());
  await p.waitForSelector(".cmsg--bot .cmsg__q", { timeout: 240000 });
  await p.waitForTimeout(2500);
  await p.evaluate(() => document.scrollingElement.scrollTo(0, 0));
  await p.waitForTimeout(500);
  await p.screenshot({ path: "shots/r-chat.png" });
  await p.screenshot({ path: "shots/r-chat-full.png", fullPage: true });

  // 2. Accueil, bibliothèque, Pro.
  await go("/", 2500);
  await p.screenshot({ path: "shots/r-accueil.png" });
  await p.locator("#outils").evaluate((e) => { const sc = document.scrollingElement; sc.scrollTo(0, sc.scrollTop + e.getBoundingClientRect().top - 10); });
  await p.waitForTimeout(2500);
  await p.screenshot({ path: "shots/r-bibliotheque.png" });
  await go("/pro", 3000);
  await p.screenshot({ path: "shots/r-pro.png" });
  await go("/app", 3000);
  await p.screenshot({ path: "shots/r-app.png" });
  await b.close();
  console.log("ok");
})().catch((e) => { console.error(e.message); process.exit(1); });
