// Démo de l'accueil en anglais, cadrée comme la capture de la slide 2 du deck de l'équipe (pastilles 1, 2, 3 au même endroit). Leur capture a été faite avec un zoom de 125 %, reproduit ici.
// NODE_PATH=~/gererseul-guide/node_modules node shot-mock-en.js [--hide-fr]
const { chromium } = require("playwright");
const HIDE = process.argv.includes("--hide-fr");
const LOCAL = process.argv.includes("--local");
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1522, height: 744 }, deviceScaleFactor: 3.125 });
  await p.addInitScript(() => { try { localStorage.setItem("aucteva.lang", "en"); } catch {} });
  // --local : le JS et le CSS de demo/public (pas encore déployés) sur les données du site en ligne.
  if (LOCAL) await p.route(/aucteva\.pages\.dev\/[^?#]+\.(js|css)(\?.*)?$/, (r) => {
    const f = require("path").join(__dirname, "../demo/public", new URL(r.request().url()).pathname);
    if (!require("fs").existsSync(f)) return r.continue();
    r.fulfill({ status: 200, contentType: f.endsWith(".css") ? "text/css" : "text/javascript", body: require("fs").readFileSync(f) });
  });
  await p.goto("https://aucteva.pages.dev/", { waitUntil: "networkidle" });
  await p.waitForTimeout(3500);
  const mock = p.locator(".pub-mock").first();
  await mock.scrollIntoViewIfNeeded();
  const row = p.locator(".pub-mock .mock__an >> text=Where is my data stored?").first();
  await row.click(); await p.waitForTimeout(1800);
  const info = await p.evaluate((hide) => {
    const m = document.querySelector(".pub-mock");
    // Le texte d'explication vient du registre, rédigé en français seulement : on le repère pour le masquer en anglais.
    const fr = [...m.querySelectorAll("p, div")].filter((e) => e.children.length === 0 && /^Le fournisseur|^L'outil|^Les conditions/.test(e.textContent.trim()));
    if (hide) fr.forEach((e) => (e.style.display = "none"));
    window.scrollTo(0, window.scrollY + m.getBoundingClientRect().top - 80);
    return { fr: fr.map((e) => e.className + " | " + e.textContent.trim().slice(0, 60)) };
  }, HIDE);
  await p.waitForTimeout(600);
  const bb = await mock.boundingBox();
  console.log(JSON.stringify(info), JSON.stringify(bb));
  await p.screenshot({ path: `shots/r-mock-en${HIDE ? "-nofr" : ""}${LOCAL ? "-palette" : ""}.png`, clip: { x: bb.x + 11.2, y: bb.y + 6.4, width: 1102.4, height: 545.6 } });
  await b.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
