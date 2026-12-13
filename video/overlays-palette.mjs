// Variante aux couleurs de la nouvelle palette d'Aucteva (encre, ivoire, or). Rend les légendes, le badge « accéléré » et la carte de fin en PNG 1920x1080 (fond transparent).
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
const spec = JSON.parse(fs.readFileSync(process.argv[2] || 'overlays.json', 'utf8'));  // node overlays.mjs [overlays-en.json]
const dir = path.resolve('ov');
const CSS = `@font-face{font-family:M;src:url(file://${dir}/montserrat.woff2) format("woff2");font-weight:400 800}
*{margin:0;box-sizing:border-box}html,body{width:1920px;height:1080px;background:transparent;font-family:M,sans-serif;-webkit-font-smoothing:antialiased}
.cap{position:absolute;left:50%;bottom:52px;transform:translateX(-50%);max-width:1640px;width:max-content;background:#172C3C;color:#fff;font-weight:600;font-size:54px;line-height:1.22;letter-spacing:-.01em;padding:24px 48px 28px;border-radius:20px;text-wrap:balance;box-shadow:0 10px 30px rgba(23,44,60,.28);text-align:center}
.cap.raised{bottom:250px}.cap.wide{width:1820px!important;max-width:1820px}
.badge{position:absolute;right:44px;top:116px;background:rgba(255,255,255,.97);color:#172C3C;font-weight:700;font-size:34px;padding:14px 28px 14px 22px;border-radius:999px;box-shadow:0 6px 18px rgba(23,44,60,.18);display:flex;gap:10px;align-items:center}
.badge svg{width:36px;height:36px}
.end{position:absolute;inset:0;background:#F5F3ED;display:flex;align-items:center;justify-content:center;gap:90px}
.end img.m{width:560px;height:560px;object-fit:contain}
.end .t{display:flex;flex-direction:column;gap:34px;max-width:820px}
.end .logo{width:440px}
.end h2{font-size:64px;line-height:1.12;font-weight:800;color:#172C3C;letter-spacing:-.02em}
.end p{font-size:38px;font-weight:500;color:#172C3C}
.end .url{display:inline-block;margin-top:6px;font-weight:800;font-size:52px;color:#172C3C;background:#DAF9FF;padding:4px 18px 8px;border-radius:10px}`;
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
for (const [name, html] of Object.entries(spec)) {
  fs.writeFileSync(`${dir}/_tmp.html`, `<!doctype html><meta charset="utf-8"><style>${CSS}</style><body>${html.replaceAll('{DIR}', 'file://' + dir)}</body>`);
  await p.goto(`file://${dir}/_tmp.html`);
  await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(150);
  // Boîte ajustée à la largeur réelle des lignes une fois le texte coupé.
  await p.evaluate(() => document.querySelectorAll('.cap:not(.wide)').forEach((c) => {
    const r = document.createRange(); r.selectNodeContents(c);
    const rects = [...r.getClientRects()]; const w = Math.max(...rects.map((x) => x.right)) - Math.min(...rects.map((x) => x.left));
    const cs = getComputedStyle(c); c.style.width = Math.ceil(w + parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight) + 2) + 'px';
  }));
  await p.screenshot({ path: `ov/${name}.png`, omitBackground: true });
}
await b.close();
console.log(Object.keys(spec).length, 'calques');
