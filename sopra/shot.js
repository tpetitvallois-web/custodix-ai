const { chromium } = require("playwright");
const URL = "https://aucteva.pages.dev/";
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 750 }, deviceScaleFactor: 2 });
  await p.addInitScript(() => { try { localStorage.setItem("aucteva.lang", "en"); } catch {} });
  for (const id of ["CX-2026-0013", "CX-2026-0012"]) {
    await p.goto(URL + "app/dossier/" + id, { waitUntil: "networkidle" });
    await p.waitForTimeout(2500);
    await p.screenshot({ path: `shots/${id}.png` });
    const train = p.locator('.dim[data-dim="training"]');
    console.log(id, await p.title(), await train.count());
    if (await train.count()) {
      if (!(await train.evaluate((e) => e.classList.contains("is-open")))) await train.locator("> button").click();
      const g = train.locator("[data-go]").first(); if (await g.count()) await g.click();
      await p.waitForTimeout(900);
      await train.evaluate((e) => { const sc = document.scrollingElement; const r = e.getBoundingClientRect(); sc.scrollTo(0, sc.scrollTop + r.top - 120); });
      await p.waitForTimeout(700);
      await p.screenshot({ path: `shots/${id}-training.png` });
    }
  }
  await b.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
