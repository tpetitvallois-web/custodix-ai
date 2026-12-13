// node capchat.mjs <nom> "<question>"
import { start, BASE } from './lib.mjs';
import fs from 'node:fs';
const [name, q] = process.argv.slice(2);
const s = await start(name);
const p = s.page;
await p.goto(BASE + '/', { waitUntil: 'networkidle' });
await s.move(1300, 330, 10); await s.rec(); s.mark('home');
await s.wait(1800);
await s.click(p.locator('#pub-ask .ask__input').first(), 1100, 0.3);
await s.wait(400); s.mark('type');
await s.type(q, 60);
await s.wait(700);
await s.click(p.locator('#pub-ask .ask__send').first(), 600); s.mark('send');
await p.waitForURL(/\/chat\//, { timeout: 60000 }); s.mark('chat');
const t0 = Date.now();
await p.locator('.cmsg--bot .cmsg__q, .cmsg--bot .cmsg__tip').first().waitFor({ timeout: 300000 }).catch(() => console.log('pas de citation'));
s.mark('answer'); console.log('attente', ((Date.now() - t0) / 1000).toFixed(0), 's');
await s.wait(2500);
await s.move(1500, 700, 900);
const q1 = p.locator('.cmsg--bot .cmsg__q').first();
if (await q1.count()) { await q1.scrollIntoViewIfNeeded(); await s.wait(600); await s.moveTo(q1, 1200, 0.85, 0.3); s.mark('quote'); }
await s.wait(3500);
await s.smoothScroll(400, 2000); await s.wait(2500); s.mark('end');
fs.writeFileSync(`raw/${name}/answer.html`, await p.locator('#thread').innerHTML());
await p.screenshot({ path: `raw/${name}-full.png`, fullPage: true });
await s.stop();
