// Rendu du deck Sopra en PDF (6 slides 1920x1080) + aperçus PNG + contrôle de débordement.
// NODE_PATH=~/gererseul-guide/node_modules node render.js
const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  await p.goto("file://" + __dirname + "/deck.html", { waitUntil: "networkidle" });
  await p.evaluate(() => document.fonts.ready);
  const r = await p.$$eval(".slide", (ss) => ss.map((s, i) => {
    const top = s.getBoundingClientRect().top;
    const foot = s.querySelector(".foot").getBoundingClientRect().top - top;
    let max = 0;
    s.querySelectorAll("*:not(.foot):not(.foot *)").forEach((e) => { const bb = e.getBoundingClientRect(); if (bb.bottom - top > max) max = bb.bottom - top; });
    return { slide: i + 1, contentBottom: Math.round(max), footTop: Math.round(foot) };
  }));
  console.log(JSON.stringify(r));
  console.log("fonts", await p.evaluate(() => [document.fonts.check("20px Barlow"), document.fonts.check("20px 'Barlow Semi Condensed'"), document.fonts.check("20px Charter")]));
  const els = await p.$$(".slide");
  for (let i = 0; i < els.length; i++) await els[i].screenshot({ path: `prev-${i + 1}.png` });
  await p.pdf({ path: "Aucteva_Sopra-Steria-Challenge_2026-2027.pdf", width: "1920px", height: "1080px", printBackground: true, preferCSSPageSize: true });
  await b.close();
})();
