// Rend cover-sopra.html en PNG 1024x576 (rendu à 2x puis réduit, pour un texte net). NODE_PATH=~/gererseul-guide/node_modules:../deck/node_modules node cover-sopra.js
const { chromium } = require("playwright"); const path = require("path"); const sharp = require("sharp");
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1024, height: 576 }, deviceScaleFactor: 2 });
  await p.goto("file://" + path.join(__dirname, "cover-sopra.html")); await p.evaluate(() => document.fonts.ready);
  const buf = await p.screenshot({ type: "png" }); await b.close();
  await sharp(buf).resize(1024, 576).png().toFile(path.join(__dirname, "aucteva-sopra-1024x576.png"));
  console.log("ok sopra/aucteva-sopra-1024x576.png");
})();
