// node capreplay.mjs <nom> <CV-id> : rejoue une vraie conversation déjà lue, avec le front local, sans nouvelle lecture.
// Le serveur est simulé pour cette seule conversation : d'abord l'état « en cours » (comme pendant la vraie lecture,
// avec les mêmes durées), puis la réponse réelle telle qu'enregistrée.
import { start, BASE } from './lib.mjs';
const [name, id] = process.argv.slice(2);
const final = (await (await fetch(`${BASE}/api/conversations/${id}`)).json()).conversation;
const [user, bot] = final.messages;
const dAnswer = bot.at - user.at, dSearch = final.recherche ? final.recherche.at - user.at : null;
console.log(id, 'réponse après', dAnswer, 'ms', dSearch ? `recherche finie après ${dSearch} ms` : '');
const s = await start(name, { localFront: true });
const p = s.page;
let t0 = null;
const state = () => {
  const el = t0 === null ? 0 : Date.now() - t0, now0 = t0 ?? Date.now();
  if (el >= dAnswer) return final;
  const u = { ...user, at: now0 };
  if (dSearch !== null && el < dSearch) return { ...final, statut: 'en_cours', phase: 'recherche', recherche: null, pieces: [], messages: [{ ...u, pieces: [] }] };
  return { ...final, statut: 'en_cours', phase: 'reponse', recherche: final.recherche ? { ...final.recherche, at: now0 + dSearch } : null, messages: [u] };
};
await p.route(new RegExp(`/api/conversations/${id}$`), (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, conversation: state() }) }));
await s.move(1185, 560, 10);
t0 = Date.now();
await p.goto(`${BASE}/chat/${id}`); await s.rec(); s.mark('chat');
await p.locator('.cmsg--bot .cmsg__q').first().waitFor({ timeout: 120000 });
s.mark('answer');
await s.wait(2500);
await s.move(1500, 700, 900);
const q1 = p.locator('.cmsg--bot .cmsg__q').first();
await q1.scrollIntoViewIfNeeded(); await s.wait(600); await s.moveTo(q1, 1200, 0.85, 0.3); s.mark('quote');
await s.wait(3500);
await s.smoothScroll(400, 2000); await s.wait(2500); s.mark('end');
await s.stop();
