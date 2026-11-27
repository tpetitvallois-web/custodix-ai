// Image d'aperçu des liens (Open Graph), 1200 x 630, prise sur l'accueil en ligne.
const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1520, height: 798 }, deviceScaleFactor: 2 });
  await p.addInitScript(() => { try { localStorage.setItem("aucteva.lang", "fr"); } catch {} });
  await p.goto("https://aucteva.pages.dev/", { waitUntil: "networkidle" });
  await p.waitForTimeout(2500);
  await p.evaluate(() => { const i = document.querySelector("#pa-i"); i.value = "ChatGPT garde-t-il mes conversations ?"; i.placeholder = ""; });
  await p.screenshot({ path: process.argv[2] });
  await b.close();
})();
