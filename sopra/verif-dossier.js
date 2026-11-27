// Vérifie en production qu'ouvrir un domaine de vigilance amène le contrat au passage cité, sans bouton à presser.
const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = []; p.on("pageerror", (e) => errors.push(e.message));
  await p.addInitScript(() => { try { localStorage.setItem("aucteva.lang", "fr"); } catch {} });
  await p.goto("https://aucteva.pages.dev/app/dossier/" + (process.argv[2] || "CX-2026-0067"), { waitUntil: "networkidle" }); await p.waitForTimeout(2500);
  const res = [];
  for (const dim of ["retention", "transfer", "liability"]) {
    const before = await p.$eval("#doc", (d) => d.scrollTop);
    const open = await p.$eval(`.dim[data-dim="${dim}"]`, (d) => d.classList.contains("is-open"));
    if (open) await p.click(`.dim[data-dim="${dim}"] > button`);
    await p.click(`.dim[data-dim="${dim}"] > button`); await p.waitForTimeout(1200);
    res.push({ dim, avant: before, apres: await p.$eval("#doc", (d) => d.scrollTop), surligne: await p.$$eval(".cite.is-focus", (m) => [...new Set(m.map((x) => x.dataset.key))].join(",")), visible: await p.$eval("#doc", (d) => { const m = d.querySelector(".cite.is-focus"); if (!m) return false; const a = d.getBoundingClientRect(), r = m.getBoundingClientRect(); return r.top >= a.top && r.top <= a.bottom; }) });
  }
  console.log(JSON.stringify(res, null, 1)); await p.screenshot({ path: "shots/dossier-domaine.png" }); console.log("erreurs:", errors.length ? errors : "aucune"); await b.close();
})();
