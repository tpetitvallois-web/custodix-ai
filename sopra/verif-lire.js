// Vérifie /lire en production : bibliothèque, fiche ChatGPT, tiroir du texte source. Captures dans shots/.
// NODE_PATH=~/gererseul-guide/node_modules node verif-lire.js
const { chromium } = require("playwright");
const URL = "https://aucteva.pages.dev";
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  await p.goto(URL + "/lire", { waitUntil: "networkidle" });
  await p.waitForTimeout(2500);
  const counts = await p.$$eval(".pub-tool", (as) => as.map((a) => a.querySelector(".pub-tool__name").textContent + " : " + a.querySelector("[data-count]").textContent));
  console.log(counts.join("\n"));
  await p.screenshot({ path: "shots/lire.png" });
  await p.goto(URL + "/lire/CX-2026-0064", { waitUntil: "networkidle" });
  await p.waitForTimeout(1500);
  console.log("titre:", await p.textContent(".pub-title"), "|", await p.textContent(".pub-counts"));
  await p.screenshot({ path: "shots/lire-chatgpt.png" });
  await p.click("[data-see]");
  await p.waitForTimeout(1800);
  console.log("tiroir ouvert:", await p.$eval("#pub-drawer", (d) => d.classList.contains("is-open")), "surlignages:", await p.$$eval("#pub-src .cite", (m) => m.length), "focus:", await p.$$eval("#pub-src .cite.is-focus", (m) => m.length));
  await p.screenshot({ path: "shots/lire-chatgpt-texte.png" });
  console.log("erreurs:", errors.length ? errors : "aucune");
  await b.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
