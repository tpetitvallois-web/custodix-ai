// Suivi d'attente animé des conversations (grand public et Pro) : étapes, chronomètre, barre de progression.
// La recherche et la récupération des pages sont des étapes réelles (phase « recherche » côté serveur) ; dans la phase
// « réponse », lecture, vérification et rédaction se font en un seul appel : leur enchaînement suit une estimation, dite comme telle.
import { getLang } from "./i18n.js";
import { esc } from "./ui.js";
import { mascotSVG } from "./mascot.js";

const L = (fr, en) => (getLang() === "en" ? en : fr);
const STEPS = {
  search: () => [L("Recherche des conditions officielles en ligne", "Searching for the official terms online"), L("Récupération des pages sur le site de l'éditeur", "Fetching the pages from the publisher's site")],
  read: () => [L("Lecture des conditions de l'outil", "Reading the tool's terms"), L("Vérification de chaque citation, mot pour mot", "Checking every quote, word for word"), L("Rédaction de la réponse", "Writing the answer")],
};
const DUR = { search: [12, 5], read: [9, 4, 6] }; // secondes estimées par étape

// opts : { phase: "recherche" | "reponse", reading: bool (documents joints), searched: bool (recherche déjà faite), started: ms,
//         mascot: bool (affiche la mascotte qui lit, côté grand public) }
export function waitHTML(opts) {
  const steps = [], durs = [];
  if (opts.phase === "recherche" || opts.searched) { steps.push(...STEPS.search()); durs.push(...DUR.search); }
  if (opts.reading || opts.phase === "recherche") { steps.push(...STEPS.read()); durs.push(...DUR.read); }
  if (!steps.length) { steps.push(L("Préparation de la réponse", "Preparing the answer")); durs.push(8); }
  const done = opts.phase === "reponse" && opts.searched ? 2 : 0; // la recherche est terminée quand la réponse est demandée
  const cap = opts.phase === "recherche" ? 1 : steps.length - 1; // pendant la recherche, on ne dépasse pas la récupération
  const track = `<div class="wp" data-started="${Number(opts.started) || Date.now()}" data-durs="${durs.join(",")}" data-done="${done}" data-cap="${cap}">
    <div class="wp__bar"><i></i></div>
    <ol class="wp__steps">${steps.map((s, i) => `<li data-i="${i}"><span class="wp__dot" aria-hidden="true"></span><span>${esc(s)}</span></li>`).join("")}</ol>
    <p class="wp__time"><span data-elapsed>0 s</span>${opts.phase === "reponse" ? ` <span class="wp__est">${L("Étapes indicatives", "Indicative steps")}</span>` : ""}</p>
  </div>`;
  return opts.mascot ? `<div class="wp-m"><div class="wp-m__mascot">${mascotSVG({ size: 96 })}</div>${track}</div>` : track;
}

// Met à jour tous les suivis présents dans la page : étape active, étapes faites, chronomètre, barre.
function tick() {
  document.querySelectorAll(".wp").forEach((w) => {
    const started = Number(w.dataset.started), durs = w.dataset.durs.split(",").map(Number), done = Number(w.dataset.done), cap = Number(w.dataset.cap);
    const el = Math.max(0, (Date.now() - started) / 1000);
    const offset = durs.slice(0, done).reduce((a, b) => a + b, 0);
    let t = el + offset, active = 0;
    for (let i = 0; i < durs.length; i++) { if (t >= durs[i] && i < durs.length - 1) { t -= durs[i]; active = i + 1; } else break; }
    active = Math.max(done, Math.min(active, cap));
    w.querySelectorAll("li").forEach((li) => { const i = Number(li.dataset.i); li.className = i < active ? "is-done" : i === active ? "is-active" : ""; });
    const total = durs.reduce((a, b) => a + b, 0);
    w.querySelector(".wp__bar i").style.width = `${Math.min(94, ((el + offset) / total) * 100)}%`;
    w.querySelector("[data-elapsed]").textContent = `${Math.round(el)} s`;
  });
}
let timer = null;
export function startWaitTicker() { if (!timer) timer = setInterval(tick, 500); requestAnimationFrame(tick); }
export function stopWaitTicker() { clearInterval(timer); timer = null; }
