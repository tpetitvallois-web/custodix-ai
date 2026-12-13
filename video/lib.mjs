// Captation : Chrome headless, frames du screencast CDP horodatées, curseur dessiné dans la page.
import { chromium } from 'playwright';
import fs from 'node:fs';
export const BASE = 'https://aucteva.pages.dev';
const K = Number(process.env.SLOW || 1); // ralenti de captation, compensé au montage
const CURSOR = `
(() => {
  if (window.__cur) return; window.__cur = 1;
  const mk = () => {
    const c = document.createElement('div'); c.id = '__cursor';
    c.innerHTML = '<svg width="34" height="34" viewBox="0 0 24 24"><path d="M4 2.5 L4 19 L8.6 14.8 L11.6 21.4 L14.4 20.2 L11.5 13.7 L17.8 13.7 Z" fill="#111" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/></svg>';
    Object.assign(c.style, { position: 'fixed', left: '0', top: '0', zIndex: 2147483647, pointerEvents: 'none', transform: 'translate(var(--x,960px), var(--y,540px))', filter: 'drop-shadow(0 2px 3px rgba(0,0,0,.35))' });
    document.documentElement.appendChild(c);
    const st = document.createElement('style'); st.textContent = '.__ripple{position:fixed;z-index:2147483646;pointer-events:none;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;border:3px solid #FFC629;animation:__rp .55s ease-out forwards}@keyframes __rp{from{transform:scale(.3);opacity:1}to{transform:scale(1.4);opacity:0}}';
    document.documentElement.appendChild(st);
    const pos = JSON.parse(sessionStorage.getItem('__pos') || '[960,540]');
    c.style.setProperty('--x', pos[0] + 'px'); c.style.setProperty('--y', pos[1] + 'px');
    addEventListener('mousemove', (e) => { c.style.setProperty('--x', e.clientX + 'px'); c.style.setProperty('--y', e.clientY + 'px'); sessionStorage.setItem('__pos', JSON.stringify([e.clientX, e.clientY])); }, true);
    addEventListener('mousedown', (e) => { const r = document.createElement('div'); r.className = '__ripple'; r.style.left = e.clientX + 'px'; r.style.top = e.clientY + 'px'; document.documentElement.appendChild(r); setTimeout(() => r.remove(), 700); }, true);
  };
  if (document.documentElement) mk(); else addEventListener('DOMContentLoaded', mk);
})();`;

const PUB = '/Users/tom/custodix-ai/demo/public';
export async function start(name, { dpr = 1.5, w = 1920, h = 1080, localFront = false, noSend = false, lang = 'fr' } = {}) {
  const browser = await chromium.launch({ channel: 'chromium', args: ['--hide-scrollbars'] });
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, locale: lang === 'en' ? 'en-GB' : 'fr-FR' });
  await ctx.addInitScript(CURSOR);
  // lang : langue de l'interface du site (clé aucteva.lang lue par i18n.js).
  await ctx.addInitScript(`try { localStorage.setItem('aucteva.lang', '${lang}'); } catch {}`);
  // localFront : le site en ligne (données réelles) avec le JS et le CSS du dossier local, pas encore déployés.
  if (localFront) await ctx.route(/aucteva\.pages\.dev\/[^?#]+\.(js|css)(\?.*)?$/, (r) => {
    const f = PUB + new URL(r.request().url()).pathname;
    if (!fs.existsSync(f)) return r.continue();
    r.fulfill({ status: 200, contentType: f.endsWith('.css') ? 'text/css' : 'text/javascript', body: fs.readFileSync(f) });
  });
  // noSend : aucune question ne part (aucune lecture déclenchée).
  if (noSend) await ctx.route(/\/api\/conversations/, (r) => r.request().method() === 'POST' ? r.abort() : r.continue());
  const page = await ctx.newPage();
  const dir = `raw/${name}`; fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const cdp = await ctx.newCDPSession(page);
  const frames = []; const marks = [];
  cdp.on('Page.screencastFrame', async (f) => {
    const i = frames.length; const file = `${dir}/f${String(i).padStart(6, '0')}.jpg`;
    fs.writeFileSync(file, Buffer.from(f.data, 'base64')); frames.push([file, f.metadata.timestamp]);
    cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
  });
  const rec = async () => cdp.send('Page.startScreencast', { format: 'jpeg', quality: 82, maxWidth: w * dpr, maxHeight: h * dpr, everyNthFrame: 1 });
  let mx = 960, my = 540;
  const api = {
    page, ctx, browser, rec,
    mark: (label) => { marks.push([label, Date.now() / 1000]); console.log('mark', label, frames.length); },
    wait: (ms) => page.waitForTimeout(ms * K),
    async move(x, y, ms = 700) {
      ms *= K;
      const n = Math.max(8, Math.round(ms / 16)); const x0 = mx, y0 = my;
      for (let i = 1; i <= n; i++) { const t = i / n, e = t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; await page.mouse.move(x0 + (x - x0) * e, y0 + (y - y0) * e); await page.waitForTimeout(ms / n); }
      mx = x; my = y;
    },
    async moveTo(loc, ms, dx = 0.5, dy = 0.5) { await loc.scrollIntoViewIfNeeded(); const b = await loc.boundingBox(); await api.move(b.x + b.width * dx, b.y + b.height * dy, ms); },
    async click(loc, ms = 700, dx, dy) { await api.moveTo(loc, ms, dx, dy); await page.waitForTimeout(180 * K); await page.mouse.down(); await page.waitForTimeout(90 * K); await page.mouse.up(); },
    async type(text, delay = 55) { for (const ch of text) { await page.keyboard.type(ch); await page.waitForTimeout(delay + Math.random() * 40); } },
    async smoothScroll(dy, ms = 1200) {
      ms *= K; await page.evaluate(([dy, ms]) => new Promise((r) => { const y0 = scrollY, t0 = performance.now(); const f = (t) => { const p = Math.min(1, (t - t0) / ms), e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; scrollTo(0, y0 + dy * e); p < 1 ? requestAnimationFrame(f) : r(); }; requestAnimationFrame(f); }), [dy, ms]); },
    async stop() {
      await cdp.send('Page.stopScreencast').catch(() => {});
      await page.waitForTimeout(300);
      fs.writeFileSync(`${dir}/frames.json`, JSON.stringify({ frames, marks, url: page.url() }));
      await browser.close();
      const d = frames.length ? frames.at(-1)[1] - frames[0][1] : 0;
      console.log(name, frames.length, 'frames,', d.toFixed(1), 's,', (frames.length / d).toFixed(1), 'fps');
    },
  };
  return api;
}
