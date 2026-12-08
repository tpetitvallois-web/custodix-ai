// Capture de la home pour la slide 2 du deck Sopra : une question tapée dans le chat, et la démo en direct juste en dessous.
// NODE_PATH=~/gererseul-guide/node_modules node shot-home-sopra.js
const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 960 }, deviceScaleFactor: 2 });
  await p.addInitScript(() => { try { localStorage.setItem("aucteva.lang", "en"); } catch {} });
  await p.goto("https://aucteva.pages.dev/", { waitUntil: "networkidle" });
  await p.waitForTimeout(3500);
  const input = p.locator(".ask textarea, .ask input[type=text], form textarea").first();
  await input.click();
  await input.type("Does ChatGPT use my conversations to train its AI?", { delay: 10 });
  // Mise en page resserrée pour la slide : moins de vide au-dessus du titre et entre la barre et la démo.
  await p.evaluate(() => {
    const h1 = document.querySelector("h1"), sec = h1.closest("section") || h1.parentElement;
    sec.style.paddingTop = "150px"; sec.style.paddingBottom = "28px";
    const mock = document.querySelector(".pub-mock"); const host = mock && mock.parentElement;
    if (host) host.style.marginTop = "0px";
  });
  const row = p.locator(".pub-mock .mock__an >> text=Are my conversations used to train the AI?").first();
  if (await row.count()) { await row.click(); await p.waitForTimeout(1500); }
  await input.click();
  await p.waitForTimeout(600);
  await p.screenshot({ path: "shots/pub-home-chat.png" });
  await b.close();
  console.log("ok");
})().catch((e) => { console.error(e.message); process.exit(1); });
