// node caphome.mjs <nom> "<question>" : accueil, frappe de la question et clic sur Envoyer, sans rien envoyer.
import { start, BASE } from './lib.mjs';
const [name, q] = process.argv.slice(2);
const s = await start(name, { localFront: true, noSend: true });
const p = s.page;
await p.goto(BASE + '/', { waitUntil: 'networkidle' });
await s.move(1300, 330, 10); await s.rec(); s.mark('home');
await s.wait(1800);
await s.click(p.locator('#pub-ask .ask__input').first(), 1100, 0.3);
await s.wait(400); s.mark('type');
await s.type(q, 60);
await s.wait(700);
await s.click(p.locator('#pub-ask .ask__send').first(), 600); s.mark('send');
await s.wait(400);
await p.screenshot({ path: `raw/${name}-last.png` });
await s.stop();
