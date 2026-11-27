// Vérifie l'accueil grand public en production : barre, aperçu en direct, logos, photos, saisie d'une question, tarifs.
// NODE_PATH=~/gererseul-guide/node_modules node verif-accueil.js
const { chromium } = require("playwright");
const BASE = "https://aucteva.pages.dev";
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  await p.addInitScript(() => { try { localStorage.setItem("aucteva.lang", "fr"); } catch {} });
  await p.goto(BASE + "/", { waitUntil: "networkidle" });
  await p.waitForTimeout(3500);
  await p.screenshot({ path: "shots/accueil-haut.png" });
  console.log("aperçu:", await p.$$eval(".pub-row", (r) => r.length), "lignes,", await p.$$eval(".pub-mock .cite", (c) => c.length), "surlignages, note:", (await p.textContent(".pub-mock__note")).slice(0, 80));
  await p.click('[data-ex="2"]'); await p.waitForTimeout(3000);
  console.log("après HireVue:", await p.textContent(".pub-mock .mock__title strong"));
  await p.screenshot({ path: "shots/accueil-hirevue.png" });
  await p.screenshot({ path: "shots/accueil-page.png", fullPage: true });
  console.log("logos chargés:", await p.$$eval(".pub-tool img", (i) => i.filter((x) => x.naturalWidth > 0).length), "/ 15");
  await p.fill("#pa-i", "Snapchat garde-t-il mes photos ?"); await p.press("#pa-i", "Enter"); await p.waitForTimeout(2500);
  console.log("question → ", new URL(p.url()).pathname + new URL(p.url()).search, "| surlignée:", await p.$$eval(".pub-q.is-asked h2", (h) => h.map((x) => x.textContent)));
  await p.goto(BASE + "/", { waitUntil: "networkidle" });
  await p.fill("#pa-i", "Perplexity"); await p.press("#pa-i", "Enter"); await p.waitForTimeout(500);
  console.log("inconnu:", (await p.textContent(".pub-askmsg")).slice(0, 60));
  await p.goto(BASE + "/tarifs", { waitUntil: "networkidle" }); await p.waitForTimeout(800);
  await p.screenshot({ path: "shots/tarifs.png" });
  console.log("erreurs:", errors.length ? errors : "aucune");
  await b.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
