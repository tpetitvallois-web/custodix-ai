// Captures de la version grand public (Aucteva pour tous) pour le deck Sopra, en anglais, 2x, même ratio que les autres captures.
// NODE_PATH=~/gererseul-guide/node_modules node shots-sopra.js
const { chromium } = require("playwright");
const URL = "https://aucteva.pages.dev";
const VP = { width: 1280, height: 750 };
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: VP, deviceScaleFactor: 2 });
  await p.addInitScript(() => { try { localStorage.setItem("aucteva.lang", "en"); } catch {} });
  const go = async (path, wait = 2500) => { await p.goto(URL + path, { waitUntil: "networkidle" }); await p.waitForTimeout(wait); };

  await go("/", 2000);
  await p.screenshot({ path: "shots/pub-accueil.png" });
  await p.locator("#outils").evaluate((e) => { const sc = document.scrollingElement; sc.scrollTo(0, sc.scrollTop + e.getBoundingClientRect().top - 10); });
  await p.waitForTimeout(3000);
  await p.screenshot({ path: "shots/pub-bibliotheque.png" });

  await go("/lire/CX-2026-0064");
  await p.locator(".pub-summary").evaluate((e) => { const sc = document.scrollingElement; sc.scrollTo(0, sc.scrollTop + e.getBoundingClientRect().top - 70); });
  await p.waitForTimeout(500);
  await p.screenshot({ path: "shots/pub-fiche.png" });

  await go("/lire/CX-2026-0012");
  await p.locator('[data-see="outputs"]').first().click();
  await p.waitForTimeout(2200);
  await p.screenshot({ path: "shots/pub-texte.png" });
  await b.close();
  console.log("ok");
})().catch((e) => { console.error(e.message); process.exit(1); });
