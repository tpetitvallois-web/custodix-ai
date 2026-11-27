// Vérifie la barre du haut (couleur, menu grand public) et le lien d'ancre depuis une autre page.
const { chromium } = require("playwright");
const BASE = "https://aucteva.pages.dev";
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = []; p.on("pageerror", (e) => errors.push(e.message));
  await p.addInitScript(() => { try { localStorage.setItem("aucteva.lang", "fr"); } catch {} });
  await p.goto(BASE + "/tarifs", { waitUntil: "networkidle" });
  console.log("barre:", await p.$eval(".sitebar", (e) => getComputedStyle(e).backgroundColor), "| menu:", await p.$$eval(".sitenav a", (a) => a.filter((x) => x.offsetParent).map((x) => x.textContent).join(" | ")));
  await p.click('.sitenav a[href="/#outils"]'); await p.waitForTimeout(1500);
  console.log("après clic Bibliothèque:", p.url(), "| section en haut:", await p.evaluate(() => Math.round(document.getElementById("outils").getBoundingClientRect().top)));
  await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(800);
  await p.screenshot({ path: "shots/accueil-menu.png", clip: { x: 0, y: 0, width: 1440, height: 420 } });
  console.log("police:", await p.$eval("h1", (e) => getComputedStyle(e).fontFamily + " " + getComputedStyle(e).fontWeight), "| erreurs:", errors.length ? errors : "aucune");
  await b.close();
})();
