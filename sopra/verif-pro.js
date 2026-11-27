// Captures pleine page de la version Pro (site et application) pour contrôler la charte.
const { chromium } = require("playwright");
const BASE = "https://aucteva.pages.dev";
const PAGES = [["pro", "/pro"], ["produit", "/produit"], ["fonctionnement", "/fonctionnement"], ["cas-usage", "/cas-usage"], ["securite", "/securite"], ["demo", "/demo"], ["app", "/app"], ["app-dossier", "/app/dossier/CX-2026-0050"], ["app-registre", "/app/registre"], ["app-nouveau", "/app/nouveau"]];
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = []; p.on("pageerror", (e) => errors.push(e.message));
  await p.addInitScript(() => { try { localStorage.setItem("aucteva.lang", "fr"); } catch {} });
  for (const [n, path] of PAGES) { await p.goto(BASE + path, { waitUntil: "networkidle" }); await p.waitForTimeout(2000); await p.screenshot({ path: `shots/pro-${n}.png`, fullPage: true }); }
  console.log("erreurs:", errors.length ? errors : "aucune"); await b.close();
})();
