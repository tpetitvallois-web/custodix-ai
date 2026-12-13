// Démo anglaise pour le deck Sopra (décembre 2026), sur le site en ligne, d'une seule prise :
// accueil, question tapée, vraie lecture, réponse et citation, fiche ChatGPT, « See it in the text », retour au chat.
// node cap-en.mjs en1 "Are my ChatGPT conversations used to train AI models?"
import { start, BASE } from './lib.mjs';
const [name, q] = process.argv.slice(2);
// LOCAL_FRONT=1 : le JS et le CSS de demo/public (nouvelle palette pas encore déployée) sur les données en ligne.
const s = await start(name, { lang: 'en', localFront: !!process.env.LOCAL_FRONT });
const p = s.page;
await p.goto(BASE + '/', { waitUntil: 'networkidle' });
await s.move(1300, 330, 10); await s.rec(); s.mark('home');
await s.wait(2200);
await s.click(p.locator('#pub-ask .ask__input').first(), 1100, 0.3);
await s.wait(400); s.mark('type');
await s.type(q, 55);
await s.wait(800);
await s.click(p.locator('#pub-ask .ask__send').first(), 600); s.mark('send');
await p.waitForURL(/\/chat\//, { timeout: 60000 }); s.mark('chat');
console.log('chat', p.url());
const t0 = Date.now();
await p.locator('.cmsg--bot .cmsg__q').first().waitFor({ timeout: 300000 });
s.mark('answer'); console.log('attente', ((Date.now() - t0) / 1000).toFixed(0), 's');
await s.wait(1500);
// La réponse, puis la citation retrouvée mot pour mot.
await s.moveTo(p.locator('.cmsg--bot .cmsg__text, .cmsg--bot p').first(), 1000, 0.8, 0.5); s.mark('text');
await s.wait(2500);
const q1 = p.locator('.cmsg--bot .cmsg__q').first();
await s.moveTo(q1, 1100, 0.75, 0.35); s.mark('quote');
await s.wait(3500);
// La fiche de l'outil.
const more = p.locator('.cmsg__more a').first();
await more.scrollIntoViewIfNeeded(); await s.wait(500);
await s.click(more, 1000); s.mark('more');
await p.waitForURL(/\/lire\//, { timeout: 30000 });
await p.locator('#q-training').waitFor({ timeout: 30000 });
await s.wait(1200); s.mark('fiche');
const qt = p.locator('#q-training');
await qt.evaluate((e) => { const sc = document.scrollingElement, y = sc.scrollTop + e.getBoundingClientRect().top - 150, y0 = sc.scrollTop; return new Promise((r) => { const t0 = performance.now(); const f = (t) => { const k = Math.min(1, (t - t0) / 1400), e2 = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; sc.scrollTo(0, y0 + (y - y0) * e2); k < 1 ? requestAnimationFrame(f) : r(); }; requestAnimationFrame(f); }); });
await s.wait(600); s.mark('training');
await s.moveTo(qt.locator('.pub-quote'), 1000, 0.6, 0.5); await s.wait(1800);
await s.click(qt.locator('.pub-see'), 900); s.mark('see');
await p.locator('#pub-src mark, #pub-src .cite, #pub-src [class*="cite"]').first().waitFor({ timeout: 30000 }).catch(() => console.log('surlignage non trouvé'));
await s.wait(800);
const hl = p.locator('#pub-src mark, #pub-src [class*="cite"]').first();
if (await hl.count()) { const b = await hl.boundingBox(); if (b) await s.move(Math.min(b.x + b.width * 0.5, 1880), b.y + 12, 1100); }
s.mark('hl');
await s.wait(4500);
// Retour à la réponse.
await s.click(p.locator('#pub-drawer [data-close]'), 800); await s.wait(600);
await p.goBack(); await p.locator('.cmsg--bot .cmsg__q').first().waitFor({ timeout: 30000 });
s.mark('back');
await s.wait(3000); s.mark('end');
await p.screenshot({ path: `raw/${name}-last.png` });
await s.stop();
