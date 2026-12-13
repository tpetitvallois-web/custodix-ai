// Aucteva pour tous (/lire) : ce que l'on accepte vraiment en utilisant un outil d'IA, en langage simple.
// Chaque réponse s'appuie sur la citation exacte, retrouvée mot pour mot dans le texte, que l'on peut vérifier soi-même.
// Les statuts viennent de la lecture du contrat (vérifiée par le serveur) ; les conseils sont fixes, écrits à la main, par sujet et par statut.
import { getLang, t, nbsp } from "./i18n.js";
import { api, esc, go, ICON, toast } from "./ui.js";
import { readFile } from "./files.js";
import { TOPICS } from "./engine.js";
import { fold, locate, renderDoc, scrollWithin } from "./doc.js";
import { siteLayout } from "./site.js";
import { waitHTML, startWaitTicker, stopWaitTicker } from "./wait.js";
import { mascotSVG } from "./mascot.js";

const en = () => getLang() === "en";
const L = (fr, eng) => (en() ? eng : nbsp(fr));

// Bibliothèque : contrats déjà lus. Le nom affiché est celui que les gens connaissent, le type de document est dit honnêtement.
export const LIBRARY = [
  { group: ["Assistants et chatbots", "Assistants and chatbots"], items: [
    { id: "CX-2026-0064", name: "ChatGPT", doc: ["Conditions d'utilisation pour l'Europe", "Europe Terms of Use"] },
    { id: "CX-2026-0065", name: "Gemini", doc: ["Centre de confidentialité des applis Gemini", "Gemini Apps Privacy Hub"] },
    { id: "CX-2026-0066", name: "Snapchat My AI", doc: ["Conditions d'utilisation", "Terms of Service"] },
    { id: "CX-2026-0013", name: "DeepSeek", doc: ["Conditions d'utilisation", "Terms of Use"] },
    { id: "CX-2026-0012", name: "Character.AI", doc: ["Conditions d'utilisation", "Terms of Service"] },
    { id: "CX-2026-0015", name: "Grammarly", doc: ["Conditions d'utilisation", "Terms of Service"] },
    { id: "CX-2026-0016", name: "Otter.ai", doc: ["Conditions d'utilisation", "Terms of Service"] },
  ] },
  { group: ["Recrutement : les outils qui évaluent les candidats", "Hiring: the tools that assess candidates"], items: [
    { id: "CX-2026-0024", name: "Welcome to the Jungle", doc: ["Conditions générales d'utilisation", "Terms of use"] },
    { id: "CX-2026-0020", name: "HireVue", doc: ["Conditions d'utilisation du site", "Website Terms of Use"] },
    { id: "CX-2026-0023", name: "Workable", doc: ["Conditions d'utilisation", "Terms of Service"] },
    { id: "CX-2026-0021", name: "Paradox", doc: ["Conditions d'utilisation", "Terms of Use"] },
  ] },
  { group: ["Création, travail et études", "Creation, work and studies"], items: [
    { id: "CX-2026-0007", name: "Midjourney", doc: ["Conditions d'utilisation", "Terms of Service"] },
    { id: "CX-2026-0006", name: "Jasper", doc: ["Conditions d'utilisation", "Terms of Service"] },
    { id: "CX-2026-0037", name: "Zoom", doc: ["Conditions d'utilisation", "Terms of Service"] },
    { id: "CX-2026-0014", name: "Google Workspace", doc: ["Conditions propres aux services, dont l'IA générative", "Service Specific Terms, including generative AI"] },
  ] },
];
const CURATED = new Map(LIBRARY.flatMap((g) => g.items).map((x) => [x.id, x]));

// Les questions que se pose un utilisateur, reliées aux sujets lus dans le contrat (le droit d'audit, propre aux entreprises, est laissé de côté).
const QUESTIONS = [
  { topic: "training", q: ["Mes conversations servent-elles à entraîner l'IA ?", "Are my conversations used to train the AI?"] },
  { topic: "outputs", q: ["Qui a des droits sur ce que j'écris et sur ce que l'IA produit ?", "Who holds rights over what I write and what the AI produces?"] },
  { topic: "retention", q: ["Combien de temps gardent-ils mes données, et puis-je les effacer ?", "How long do they keep my data, and can I delete it?"] },
  { topic: "subprocessors", q: ["Avec qui mes données sont-elles partagées ?", "Who else gets my data?"] },
  { topic: "transfer", q: ["Où mes données sont-elles stockées ?", "Where is my data stored?"] },
  { topic: "liability", q: ["Qui est responsable si l'IA se trompe ?", "Who is responsible if the AI gets it wrong?"] },
  { topic: "changes", q: ["Peuvent-ils changer les règles sans me demander ?", "Can they change the rules without asking me?"] },
  { topic: "security", q: ["Mes données sont-elles protégées ?", "Is my data protected?"] },
  { topic: "breach", q: ["Me préviendra-t-on en cas de fuite ?", "Will I be told about a data breach?"] },
  { topic: "automated", q: ["L'IA peut-elle décider seule à mon sujet ?", "Can the AI make decisions about me on its own?"] },
  { topic: "transparency", q: ["Me dit-on quand un contenu vient de l'IA ?", "Am I told when content comes from the AI?"] },
];

const STATUS = {
  dangereuse: { cls: "danger", cite: "cite--danger", label: ["À risque", "Risky"] },
  "ambiguë": { cls: "warn", cite: "cite--warn", label: ["Flou", "Unclear"] },
  protectrice: { cls: "ok", cite: "cite--ok", label: ["Rassurant", "Reassuring"] },
  absent: { cls: "none", cite: "", label: ["Rien d'écrit", "Not covered"] },
};
const ORDER = ["dangereuse", "ambiguë", "absent", "protectrice"];

// Conseils pratiques : [risque ou flou, rien d'écrit, rassurant], en français puis en anglais.
const TIPS = {
  training: [
    ["Cherche dans les réglages une option du type « améliorer le modèle » ou « entraînement » et désactive-la. N'y colle ni données de santé, ni documents qui concernent d'autres personnes.", "Look in the settings for an option such as \"improve the model\" or \"training\" and switch it off. Never paste health data or documents about other people."],
    ["Le texte ne dit pas si tes échanges entraînent l'IA. Pars du principe que oui et n'y mets rien de personnel.", "The text does not say whether your chats train the AI. Assume they do and keep personal details out."],
    ["Le texte s'engage à ne pas entraîner l'IA sur tes contenus. Vérifie quand même les réglages après chaque mise à jour.", "The text commits not to train the AI on your content. Still check the settings after each update."],
  ],
  outputs: [
    ["Le service garde des droits larges sur ce que tu écris. N'y dépose pas un texte, une idée ou une photo que tu veux garder pour toi.", "The service keeps broad rights over what you write. Do not upload a text, idea or photo you want to keep to yourself."],
    ["Rien n'est dit sur la propriété de tes contenus. Garde une copie de ce qui compte pour toi ailleurs.", "Nothing is said about who owns your content. Keep a copy of what matters elsewhere."],
    ["Tu gardes tes droits sur ce que tu écris et sur ce que l'IA produit pour toi.", "You keep your rights over what you write and what the AI produces for you."],
  ],
  retention: [
    ["Efface régulièrement ton historique et, si tu arrêtes le service, demande la suppression de ton compte et de tes données.", "Clear your history regularly and, if you stop using the service, ask for your account and data to be deleted."],
    ["Aucune durée n'est fixée. Efface ton historique et demande la suppression de tes données si tu pars.", "No retention period is set. Clear your history and ask for your data to be deleted when you leave."],
    ["Une durée ou une suppression est prévue. Tu peux quand même effacer ton historique toi-même.", "A retention period or deletion is set out. You can still clear your history yourself."],
  ],
  subprocessors: [
    ["Tes données peuvent passer chez d'autres entreprises. N'y écris rien que tu ne dirais pas à un inconnu.", "Your data can go to other companies. Write nothing you would not tell a stranger."],
    ["Le texte ne dit pas à qui tes données sont confiées. Reste prudent avec les informations personnelles.", "The text does not say who your data is handed to. Be careful with personal information."],
    ["Le partage avec d'autres entreprises est encadré.", "Sharing with other companies is framed."],
  ],
  transfer: [
    ["Tes données peuvent partir hors d'Europe, où tes droits sont plus difficiles à faire valoir. Si l'outil propose un stockage en Europe, choisis-le ; sinon, garde les informations sensibles pour toi.", "Your data may leave Europe, where your rights are harder to enforce. If the tool offers storage in Europe, choose it; otherwise keep sensitive information to yourself."],
    ["Le texte ne dit pas où tes données sont stockées. Garde les informations sensibles pour toi.", "The text does not say where your data is stored. Keep sensitive information to yourself."],
    ["Tes données restent stockées dans un cadre protecteur.", "Your data stays stored under a protective framework."],
  ],
  liability: [
    ["Si l'IA se trompe, c'est toi qui assumes. Vérifie toute information importante (santé, droit, argent) auprès d'une vraie source.", "If the AI is wrong, you carry the risk. Check any important information (health, law, money) with a real source."],
    ["Rien n'est dit sur la responsabilité en cas d'erreur. Vérifie toi-même les réponses importantes.", "Nothing is said about liability for errors. Check important answers yourself."],
    ["Le service assume une part de responsabilité en cas de problème.", "The service accepts some liability if something goes wrong."],
  ],
  changes: [
    ["Les règles peuvent changer à tout moment, et continuer à utiliser le service vaut accord. Relis-les de temps en temps.", "The rules can change at any time, and continuing to use the service counts as agreement. Reread them from time to time."],
    ["Le texte ne dit pas comment les règles évoluent. Relis-les de temps en temps.", "The text does not say how the rules change. Reread them from time to time."],
    ["Tu seras prévenu à l'avance si les règles changent.", "You will be warned in advance if the rules change."],
  ],
  security: [
    ["Le service ne garantit pas la sécurité de tes données. Utilise un mot de passe unique et active la double authentification si elle existe.", "The service does not guarantee your data's security. Use a unique password and turn on two-factor authentication if offered."],
    ["Aucune mesure de sécurité n'est décrite. Utilise un mot de passe unique.", "No security measures are described. Use a unique password."],
    ["Des mesures de sécurité sont décrites.", "Security measures are described."],
  ],
  breach: [
    ["Tu risques de ne pas être prévenu rapidement en cas de fuite. Change ton mot de passe si tu entends parler d'un incident.", "You may not be told quickly about a breach. Change your password if you hear of an incident."],
    ["Rien n'est prévu pour te prévenir en cas de fuite. Change ton mot de passe si tu entends parler d'un incident.", "Nothing says you will be warned of a breach. Change your password if you hear of an incident."],
    ["Le service s'engage à prévenir en cas de fuite.", "The service commits to notify breaches."],
  ],
  automated: [
    ["Si l'outil sert à évaluer des personnes (candidature, crédit...), tu peux demander qu'un humain revoie la décision (RGPD, article 22).", "If the tool is used to assess people (job application, credit...), you can ask for a human to review the decision (GDPR, Article 22)."],
    ["Le texte ne dit pas si un humain vérifie les décisions. Si l'outil t'évalue, tu peux demander une intervention humaine (RGPD, article 22).", "The text does not say whether a human checks decisions. If the tool assesses you, you can ask for human review (GDPR, Article 22)."],
    ["Une supervision humaine des décisions est prévue.", "Human oversight of decisions is provided."],
  ],
  transparency: [
    ["Les contenus produits par l'IA ne sont pas toujours signalés. Garde un œil critique sur ce que tu lis.", "AI-generated content is not always labelled. Keep a critical eye on what you read."],
    ["Rien n'oblige à signaler les contenus produits par l'IA. Garde un œil critique sur ce que tu lis.", "Nothing requires AI-generated content to be labelled. Keep a critical eye on what you read."],
    ["Les contenus produits par l'IA sont signalés.", "AI-generated content is labelled."],
  ],
};
const tipFor = (topic, status) => { const row = TIPS[topic]; if (!row) return ""; const i = status === "absent" ? 1 : status === "protectrice" ? 2 : 0; return L(...row[i]); };

// Un constat par sujet, depuis le résultat du dossier (format récent « constats » ou format d'origine par listes).
function findingsOf(r) {
  const byLabel = new Map(TOPICS.map((t) => [t.label, t.id]));
  const out = new Map();
  if (Array.isArray(r.constats) && r.constats.length) {
    for (const c of r.constats) out.set(c.topic, { status: c.statut, quote: c.citation, note: c.note });
  } else {
    for (const c of r.clauses_critiques || []) { const id = byLabel.get(c.sujet); if (id) out.set(id, { status: c.statut, quote: c.extrait, note: c.note }); }
    for (const c of r.clauses_protectrices || []) { const id = byLabel.get(c.sujet); if (id && !out.has(id)) out.set(id, { status: "protectrice", quote: c.extrait, note: c.note }); }
    for (const c of r.clauses_manquantes || []) { const id = byLabel.get(c.sujet); if (id && !out.has(id)) out.set(id, { status: "absent" }); }
  }
  return QUESTIONS.map((q) => ({ ...q, ...(out.get(q.topic) || { status: "absent" }) }));
}
const countOf = (f) => Object.fromEntries(ORDER.map((s) => [s, f.filter((x) => (x.status || "absent") === s).length]));
const nameOf = (id, d) => CURATED.get(id)?.name || d?.input?.tool || d?.resultat?.meta?.outil || id;
const docOf = (id, d) => (CURATED.get(id) ? L(...CURATED.get(id).doc) : d?.resultat?.lecture?.type_document || "");
const tagHtml = (status) => { const s = STATUS[status] || STATUS.absent; return `<span class="pub-tag pub-tag--${s.cls}">${L(...s.label)}</span>`; };
function countsLine(c) {
  const parts = [];
  if (c.dangereuse) parts.push(`<strong class="t-danger">${c.dangereuse}</strong> ${L(c.dangereuse > 1 ? "points à risque" : "point à risque", c.dangereuse > 1 ? "risky points" : "risky point")}`);
  if (c["ambiguë"]) parts.push(`<strong class="t-warn">${c["ambiguë"]}</strong> ${L(c["ambiguë"] > 1 ? "flous" : "flou", "unclear")}`);
  if (c.absent) parts.push(`<strong>${c.absent}</strong> ${L("sans réponse", "not covered")}`);
  if (c.protectrice) parts.push(`<strong class="t-ok">${c.protectrice}</strong> ${L(c.protectrice > 1 ? "rassurants" : "rassurant", "reassuring")}`);
  return parts.join(", ");
}

const cache = new Map();
async function getDossier(id) {
  if (cache.has(id)) return cache.get(id);
  const d = (await api(`/examens/${encodeURIComponent(id)}`)).dossier;
  if (d.statut === "termine") cache.set(id, d);
  return d;
}

// Logos officiels des outils (favicons ou icônes de marque), servis depuis /logos.
const LOGOS = { "CX-2026-0064": "chatgpt.png", "CX-2026-0065": "gemini.png", "CX-2026-0066": "snapchat.png", "CX-2026-0013": "deepseek.png", "CX-2026-0012": "characterai.png", "CX-2026-0015": "grammarly.svg", "CX-2026-0016": "otter.png", "CX-2026-0024": "wttj.svg", "CX-2026-0020": "hirevue.png", "CX-2026-0023": "workable.png", "CX-2026-0021": "paradox.png", "CX-2026-0007": "midjourney.png", "CX-2026-0006": "jasper.png", "CX-2026-0037": "zoom.svg", "CX-2026-0014": "googleworkspace.png" };
export const logoImg = (id, cls = "pub-logo") => (LOGOS[id] ? `<img class="${cls}" src="/logos/${LOGOS[id]}" alt="" loading="lazy">` : "");

// Reconnaître un outil de la bibliothèque et le sujet d'une question écrite librement.
const ALIASES = [
  ["CX-2026-0014", ["google workspace", "workspace", "gmail", "google docs"]],
  ["CX-2026-0024", ["welcome to the jungle", "wttj"]],
  ["CX-2026-0064", ["chatgpt", "chat gpt", "openai", "gpt"]],
  ["CX-2026-0065", ["gemini", "bard"]],
  ["CX-2026-0066", ["snapchat", "snap", "my ai"]],
  ["CX-2026-0013", ["deepseek", "deep seek"]],
  ["CX-2026-0012", ["character.ai", "character ai", "characterai"]],
  ["CX-2026-0015", ["grammarly"]], ["CX-2026-0016", ["otter"]], ["CX-2026-0020", ["hirevue"]], ["CX-2026-0023", ["workable"]],
  ["CX-2026-0021", ["paradox"]], ["CX-2026-0007", ["midjourney"]], ["CX-2026-0006", ["jasper"]], ["CX-2026-0037", ["zoom"]],
];
const findTool = (text) => { const s = ` ${text.toLowerCase()} `; for (const [id, names] of ALIASES) if (names.some((n) => s.includes(n))) return id; return null; };
const TOPIC_WORDS = [
  ["training", /entra[iî]n|apprend|am[ée]lior|train/], ["retention", /combien de temps|conserv|gard|supprim|effac|delete|keep|retain/],
  ["outputs", /droit|propri[ée]t|photo|image|vid[ée]o|own|rights/], ["subprocessors", /partag|vend|tiers|share|sell/],
  ["transfer", /o[uù] (sont|vont)|stock|h[ée]berg|chine|[ée]tats-unis|where/], ["liability", /responsab|se tromp|erreur|wrong|liab/],
  ["breach", /fuite|piratage|pirat|hack|breach|leak/], ["security", /s[ée]curit|prot[ée]g|secure/],
  ["automated", /d[ée]cid|candidat|recrut|entretien|interview|decision/], ["changes", /chang|modifi/], ["transparency", /signal|label/],
];
const findTopic = (text) => (TOPIC_WORDS.find(([, re]) => re.test(text.toLowerCase())) || [])[0] || null;

// Exemples de la barre : une vraie question, l'outil correspondant (déjà lu).
const ASK_EX = [
  { id: "CX-2026-0064", fr: "ChatGPT garde-t-il mes conversations ?", en: "Does ChatGPT keep my conversations?" },
  { id: "CX-2026-0066", fr: "Snapchat peut-il réutiliser ce que j'envoie à My AI ?", en: "Can Snapchat reuse what I send to My AI?" },
  { id: "CX-2026-0020", fr: "Que devient ma vidéo d'entretien sur HireVue ?", en: "What happens to my HireVue interview video?" },
  { id: "CX-2026-0013", fr: "Où DeepSeek stocke-t-il mes données ?", en: "Where does DeepSeek store my data?" },
  { id: "CX-2026-0012", fr: "Character.AI a-t-il des droits sur ce que j'écris ?", en: "Does Character.AI get rights over what I write?" },
  { id: "CX-2026-0065", fr: "Gemini entraîne-t-il son IA sur mes échanges ?", en: "Does Gemini train its AI on my chats?" },
];
const USE_CASE = "Usage personnel par un particulier ou un étudiant : questions de la vie courante, aide aux devoirs, rédaction, conseils. L'utilisateur peut y confier des informations personnelles sur lui-même.";

// Nouvelle lecture : adresse ou texte, puis attente du résultat.
async function newReading({ tool, url, text, source }) {
  if (!text) { const x = await api("/extraction", { url }); text = x.texte; source = x.url || url; }
  const r = await api("/examens", { tool, vendor: tool, category: "chatbot", useCase: USE_CASE, dataTypes: [], contract: text, source: source || L("Texte collé", "Pasted text"), mode: "claude" });
  go(`/lire/attente/${r.dossier.id}`);
}
const nameFromUrl = (u) => { try { const h = new URL(u).hostname.replace(/^www\./, "").split(".")[0]; return h.charAt(0).toUpperCase() + h.slice(1); } catch { return "Outil"; } };

// Barre de l'accueil : un outil, une question, une adresse ou un fichier.
function pubAsk(el, onPick) {
  const pieces = [];
  el.innerHTML = `
    <form class="ask ask--dark" novalidate>
      <div class="ask__pieces"></div>
      <div class="ask__row">
        <label class="ask__icon" for="pa-f" title="${L("Joindre les conditions (PDF, Word, texte)", "Attach the terms (PDF, Word, text)")}">${ICON.clip}<span class="sr-only">${L("Joindre un fichier", "Attach a file")}</span></label>
        <input type="file" id="pa-f" accept=".pdf,.docx,.txt,.md,application/pdf,text/plain,text/markdown,application/vnd.openxmlformats-officedocument.wordprocessingml.document">
        <textarea class="ask__input" id="pa-i" rows="1" aria-label="${L("Un outil d'IA ou ta question", "An AI tool or your question")}" aria-describedby="pa-h"></textarea>
        <button type="submit" class="ask__send" aria-label="${L("Envoyer", "Send")}">${ICON.send}</button>
      </div>
      <div class="ask__drop" aria-hidden="true">${L("Dépose les conditions ici", "Drop the terms here")}</div>
    </form>
    <div class="ask__ex"><span class="ask__exlabel">${L("Essayer avec", "Try with")}</span>${ASK_EX.map((x, i) => `<button type="button" data-ex="${i}" class="pub-chip">${logoImg(x.id, "pub-chip__logo")}${esc(CURATED.get(x.id).name)}</button>`).join("")}</div>
    <p class="ask__hint" id="pa-h">${L("Pose ta question sur un outil d'IA. Tu peux aussi coller l'adresse de ses conditions ou joindre le fichier.", "Ask your question about an AI tool. You can also paste the address of its terms or attach the file.")}</p>
    <p class="pub-askmsg" role="status" hidden></p>`;
  const form = el.querySelector("form"), input = el.querySelector("textarea"), send = el.querySelector(".ask__send"), msg = el.querySelector(".pub-askmsg"), piecesEl = el.querySelector(".ask__pieces");
  const say = (html) => { msg.innerHTML = html; msg.hidden = !html; };
  const paint = () => { piecesEl.innerHTML = pieces.map((p, i) => `<span class="chip">${esc(p.nom)} <button type="button" data-rm="${i}" aria-label="${L("Retirer", "Remove")}">×</button></span>`).join(""); piecesEl.querySelectorAll("[data-rm]").forEach((b) => b.addEventListener("click", () => { pieces.splice(Number(b.dataset.rm), 1); paint(); })); };
  const addFile = async (file) => { if (!file) return; try { const { texte } = await readFile(file); pieces.splice(0, pieces.length, { nom: file.name, texte }); paint(); say(""); input.focus(); } catch (e) { say(esc(e.message)); } };
  const grow = () => { input.style.height = "auto"; input.style.height = `${Math.min(160, input.scrollHeight)}px`; };
  // Exemples qui s'écrivent dans le champ tant qu'il est vide.
  let cur = 0, shown = "", phase = "type";
  const tick = () => {
    if (!el.isConnected) return;
    const full = ASK_EX[cur][en() ? "en" : "fr"]; let wait = 42;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { input.placeholder = full; cur = (cur + 1) % ASK_EX.length; return setTimeout(tick, 3800); }
    if (phase === "type") { shown = full.slice(0, shown.length + 1); if (shown === full) { phase = "hold"; wait = 2200; } }
    else if (phase === "hold") { phase = "erase"; wait = 30; }
    else { shown = shown.slice(0, -2); wait = 14; if (!shown) { phase = "type"; cur = (cur + 1) % ASK_EX.length; wait = 350; } }
    input.placeholder = shown; setTimeout(tick, wait);
  };
  tick();
  el.querySelectorAll("[data-ex]").forEach((b) => b.addEventListener("click", () => { const x = ASK_EX[Number(b.dataset.ex)]; input.value = x[en() ? "en" : "fr"]; grow(); say(""); onPick?.(x.id); input.focus(); }));
  input.addEventListener("input", () => { grow(); say(""); });
  input.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); form.requestSubmit(); } });
  el.querySelector('input[type="file"]').addEventListener("change", (e) => { addFile(e.target.files[0]); e.target.value = ""; });
  form.addEventListener("dragover", (e) => { e.preventDefault(); form.classList.add("is-drag"); });
  form.addEventListener("dragleave", (e) => { if (!form.contains(e.relatedTarget)) form.classList.remove("is-drag"); });
  form.addEventListener("drop", (e) => { e.preventDefault(); form.classList.remove("is-drag"); addFile(e.dataTransfer.files[0]); });
  form.addEventListener("submit", async (e) => {
    e.preventDefault(); say("");
    const text = input.value.trim();
    if (!text && !pieces.length) return input.focus();
    send.disabled = true; form.classList.add("is-busy"); say(L("Aucteva rassemble les conditions de l'outil...", "Aucteva is gathering the tool's terms..."));
    try { await startPublicChat(text || L("Voici le document.", "Here is the document."), pieces.splice(0)); }
    catch (err) { say(esc(err.message)); send.disabled = false; form.classList.remove("is-busy"); }
  });
}

// Aperçu en direct sous la barre : la vraie fiche d'un outil, le texte d'origine à gauche, les questions à droite.
async function mountPubMock(el, id) {
  el.dataset.id = id;
  el.innerHTML = `<div class="mock pub-mock"><div class="mock__bar"><div class="mock__title">${logoImg(id, "pub-mock__logo")}<strong>${esc(CURATED.get(id)?.name || id)}</strong><span class="muted small">${L("Chargement de la lecture", "Loading the reading")}</span></div></div><div class="mock__body"><div class="mock__doc"></div><div class="mock__an"></div></div></div>`;
  let d, texte;
  try { [d, texte] = await Promise.all([getDossier(id), api(`/examens/${id}/contrat`).then((x) => x.texte)]); } catch { return; }
  if (el.dataset.id !== id || !d.resultat) return;
  const f = findingsOf(d.resultat), folded = fold(texte);
  const ranges = f.filter((x) => x.quote).map((x) => { const at = locate(folded, x.quote); return at && { start: at[0], end: at[1], cls: (STATUS[x.status] || STATUS.absent).cite, key: x.topic }; });
  const doc = renderDoc(texte, ranges, { numbers: false });
  const rows = [...f].sort((a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status)).slice(0, 7);
  const first = rows.find((x) => x.quote) || rows[0];
  el.innerHTML = `
    <div class="mock pub-mock">
      <div class="mock__bar">
        <div class="mock__title">${logoImg(id, "pub-mock__logo")}<strong>${esc(nameOf(id, d))}</strong><span class="muted small">${esc(docOf(id, d))}</span></div>
        <div class="small">${countsLine(countOf(f))}</div>
      </div>
      <div class="mock__body">
        <div class="mock__doc" tabindex="0" aria-label="${L("Texte d'origine", "Original text")}">${doc.html}</div>
        <div class="mock__an">
          ${rows.map((x) => `<button type="button" class="dimrow pub-row" data-topic="${x.topic}" aria-pressed="${x.topic === first.topic}"><span class="lbl">${esc(L(...x.q))}</span>${tagHtml(x.status)}</button>`).join("")}
          <div class="pub-mock__note" aria-live="polite"></div>
          <div class="mock__cta"><a class="btn btn--sm" href="/lire/${id}">${L("Ouvrir la fiche complète", "Open the full page")}</a><span class="small muted">${L("Clique sur une question : la phrase du contrat s'affiche à gauche.", "Click a question: the contract sentence shows on the left.")}</span></div>
        </div>
      </div>
    </div>`;
  const docEl = el.querySelector(".mock__doc"), note = el.querySelector(".pub-mock__note");
  const show = (topic) => {
    const x = f.find((y) => y.topic === topic);
    el.querySelectorAll(".pub-row").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.topic === topic)));
    el.querySelectorAll(".cite.is-focus").forEach((m) => m.classList.remove("is-focus"));
    const a = doc.anchors.get(topic), m = a && el.querySelector(`#${CSS.escape(a)}`);
    if (m) { el.querySelectorAll(`.cite[data-key="${CSS.escape(m.dataset.key)}"]`).forEach((c) => c.classList.add("is-focus")); scrollWithin(docEl, m, 40); }
    note.innerHTML = `${x.note ? `<p>${esc(x.note)}</p>` : `<p>${L("Le texte ne dit rien sur ce point.", "The text says nothing on this point.")}</p>`}${tipFor(x.topic, x.status) ? `<p class="pub-mock__tip"><strong>${L("Voici ce que tu peux faire", "Here is what you can do")}</strong> ${esc(tipFor(x.topic, x.status))}</p>` : ""}`;
  };
  el.querySelectorAll(".pub-row").forEach((b) => b.addEventListener("click", () => show(b.dataset.topic)));
  requestAnimationFrame(() => show(first.topic));
}

// Accueil : la barre, l'aperçu en direct, puis comment ça marche, la bibliothèque, pour qui, la preuve, un autre outil, l'offre Pro.
// Vidéo de démonstration : rien n'est téléchargé avant qu'elle soit visible ; elle se lance alors sans son et se met
// en pause hors de l'écran. Pas de lecture automatique si le visiteur a demandé moins d'animations, ni s'il l'a mise en pause.
function autoplayWhenVisible(v) {
  if (!v || !("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  let visible = false, userPaused = false;
  v.addEventListener("pause", () => { if (visible && !document.hidden) userPaused = true; });
  v.addEventListener("play", () => { userPaused = false; });
  const io = new IntersectionObserver(([e]) => {
    if (!document.body.contains(v)) return io.disconnect();
    visible = e.isIntersecting;
    if (visible && !userPaused) { v.preload = "auto"; v.play().catch(() => {}); }
    else if (!visible && !v.paused) v.pause();
  }, { threshold: 0.5 });
  io.observe(v);
}

export function renderPublic(root) {
  document.title = L("Ce que disent vraiment les conditions d'utilisation des outils d'IA | Aucteva", "What AI tools' terms of use really say | Aucteva");
  const card = (x) => `
    <a class="pub-tool" href="/lire/${x.id}" data-id="${x.id}">
      ${logoImg(x.id)}
      <span class="pub-tool__txt"><span class="pub-tool__name">${esc(x.name)}</span><span class="pub-tool__doc">${esc(L(...x.doc))}</span><span class="pub-tool__count" data-count>${L("Chargement", "Loading")}</span></span>
    </a>`;
  siteLayout(root, `
    <section class="hero hero--ask pub-home">
      <div class="wrap">
        <div class="hero__copy">
          <div class="hero__line" aria-hidden="true"></div>
          <h1>${L("Ce que tu acceptes vraiment quand tu utilises une IA", "What you really accept when you use an AI")}</h1>
          <p class="hero__sub">${L("Aucteva lit en entier les conditions d'utilisation des outils d'IA et te répond en langage simple. Chaque réponse cite la phrase exacte du contrat, pour que tu puisses vérifier. Le service est gratuit.", "Aucteva reads the full terms of use of AI tools and answers in plain language. Every answer quotes the exact sentence of the contract, so you can check it. The service is free.")}</p>
        </div>
        <div class="hero__ask" id="pub-ask"></div>
        <div class="hero__shot" id="pub-mock"></div>
        <p class="hero__caption">${L("Voici l'interface d'Aucteva, sur des conditions déjà lues. Choisis un outil au-dessus pour changer d'exemple.", "This is Aucteva's interface, on terms already read. Pick a tool above to switch example.")}</p>
      </div>
    </section>
    <section class="sec pub-how" id="comment"><div class="wrap pub-how__in">
      <div class="pub-mascot">${mascotSVG({ size: 280, label: L("Fine Print, la mascotte d'Aucteva, lit des conditions d'utilisation à la loupe", "Fine Print, Aucteva's mascot, reads terms of use with a magnifying glass") })}</div>
      <div>
      <h2 class="pub-h2">${L("Il faut moins d'une minute pour savoir ce que dit un contrat", "It takes less than a minute to know what a contract says")}</h2>
      <div class="cols3">
        <div><h3>${L("Tu choisis un outil", "You pick a tool")}</h3><p class="muted">${L("Dans la bibliothèque, ou en collant l'adresse de ses conditions d'utilisation.", "From the library, or by pasting the address of its terms of use.")}</p></div>
        <div><h3>${L("Aucteva lit le texte en entier", "Aucteva reads the whole text")}</h3><p class="muted">${L("Le texte entier, en 45 secondes en moyenne, sur les sujets qui te concernent : entraînement, conservation, partage, responsabilité.", "The whole text, in 45 seconds on average, on what matters to you: training, retention, sharing, liability.")}</p></div>
        <div><h3>${L("Tu vérifies", "You check")}</h3><p class="muted">${L("Chaque réponse renvoie à la phrase exacte du contrat, surlignée dans le texte d'origine.", "Every answer points to the exact sentence of the contract, highlighted in the original text.")}</p></div>
      </div>
      </div>
    </div></section>
    <section class="sec pub-video" id="video"><div class="wrap pub-video__in">
      <h2 class="pub-h2">${L("Regarde Aucteva répondre à une vraie question en moins d'une minute", "Watch Aucteva answer a real question in under a minute")}</h2>
      <p class="muted">${L("La vidéo a été filmée sur le site en ligne. On y pose une question sur Character.AI, on ouvre la fiche de ChatGPT, puis Aucteva va chercher sur Internet les conditions de Granola.", "The video was filmed on the live site, in English. It asks whether ChatGPT uses your conversations to train its models, then opens the original terms with the exact sentence highlighted.")}</p>
      <figure class="pub-video__frame">
        ${en() ? `<video muted loop playsinline controls preload="none" poster="/video/aucteva-demo-en-v2.jpg" width="1920" height="1080" aria-label="Aucteva demo, subtitled in English, with background music">
          <source src="/video/aucteva-demo-en-v2.mp4" type="video/mp4">
        </video>` : `<video muted loop playsinline controls preload="none" poster="/video/aucteva-demo.jpg" width="1920" height="1080" aria-label="${L("Démonstration d'Aucteva, sous-titrée, avec une musique de fond", "")}">
          <source src="/video/aucteva-demo.webm" type="video/webm">
          <source src="/video/aucteva-demo.mp4" type="video/mp4">
        </video>`}
      </figure>
    </div></section>
    <section class="pub-sec" id="outils"><div class="wrap">
      <div class="pub-head"><h2>${L("Aucteva a déjà passé au crible les conditions de 15 outils d'IA", "Aucteva has already scrutinised the terms of 15 AI tools")}</h2><p class="muted">${L("Pour chaque outil, le compteur indique le nombre de points à risque et de points flous relevés dans le texte.", "For each tool, the counter shows how many risky and unclear points were found in the text.")}</p></div>
      ${LIBRARY.map((g, i) => `<h3 class="pub-group" id="g-${i}">${L(...g.group)}</h3><div class="pub-grid">${g.items.map(card).join("")}</div>`).join("")}
    </div></section>
    <section class="sec pub-who" id="pour-qui"><div class="wrap">
      <h2 class="pub-h2">${L("Aucteva s'adresse à celles et ceux qui utilisent l'IA sans juriste sous la main", "Aucteva is for people who use AI without a lawyer at hand")}</h2>
      <div class="pub-photos">
        <figure><img src="/img/etudiants.jpg" alt="${L("Des étudiants autour d'un ordinateur portable", "Students around a laptop")}" loading="lazy"><figcaption><strong>${L("Étudiants", "Students")}</strong>${L("Tu utilises l'IA pour tes cours, et tu la retrouves en face de toi en recrutement : HireVue, Workable et Welcome to the Jungle sont dans la bibliothèque.", "You use AI for your studies, and meet it again when you apply for jobs: HireVue, Workable and Welcome to the Jungle are in the library.")}</figcaption></figure>
        <figure><img src="/img/amis-telephone.jpg" alt="${L("Des amis regardent un téléphone", "Friends looking at a phone")}" loading="lazy"><figcaption><strong>${L("Jeunes et familles", "Young people and families")}</strong>${L("Snapchat, Character.AI, ChatGPT : savoir ce que deviennent les conversations et les photos qu'on y envoie.", "Snapchat, Character.AI, ChatGPT: know what happens to the chats and photos you send.")}</figcaption></figure>
        <figure><img src="/img/atelier.jpg" alt="${L("Un atelier en salle", "A workshop in a room")}" loading="lazy"><figcaption><strong>${L("Associations et petites structures", "Associations and small organisations")}</strong>${L("Comprendre un outil avant de l'adopter, et en parler avec son public lors d'un atelier.", "Understand a tool before adopting it, and discuss it with your public in a workshop.")}</figcaption></figure>
      </div>
    </div></section>
    <section class="sec sec--navy pub-proof" id="preuve"><div class="wrap pub-proof__in">
      <div>
        <h2>${L("Ne nous crois pas sur parole", "Don't take our word for it")}</h2>
        <p class="sec__lead">${L("Le modèle lit, puis le code vérifie. Chaque citation est cherchée mot pour mot dans le texte d'origine, et une citation introuvable est écartée avant d'arriver jusqu'à toi.", "The model reads, then the code checks. Every quote is searched word for word in the original text, and a quote that cannot be found is discarded before it reaches you.")}</p>
        <p class="pub-open">${L(`Le code d'Aucteva est <a href="https://github.com/tpetitvallois-web/custodix-ai" target="_blank" rel="noopener">open source</a>, et ses lectures sont publiées en <a href="https://huggingface.co/datasets/tom-petitv/aucteva-ai-terms-of-use" target="_blank" rel="noopener">données ouvertes</a> sur Hugging Face : tu peux tout vérifier toi-même.`, `Aucteva's code is <a href="https://github.com/tpetitvallois-web/custodix-ai" target="_blank" rel="noopener">open source</a>, and its readings are published as <a href="https://huggingface.co/datasets/tom-petitv/aucteva-ai-terms-of-use" target="_blank" rel="noopener">open data</a> on Hugging Face: you can check everything yourself.`)}</p>
      </div>
      <div class="pub-stats">
        <div><span class="pub-stat">315 / 315</span><span>${L("citations retrouvées mot pour mot", "quotes found word for word")}</span></div>
        <div><span class="pub-stat">37</span><span>${L("contrats d'outils d'IA lus en entier", "AI-tool contracts read in full")}</span></div>
        <div><span class="pub-stat">45 s</span><span>${L("de lecture en moyenne", "average reading time")}</span></div>
      </div>
    </div></section>
    <section class="pub-sec pub-sec--alt" id="lire-autre"><div class="wrap pub-new">
      <div>
        <h2>${L("Ton outil n'est pas dans la liste ?", "Is your tool not on the list?")}</h2>
        <p class="muted">${L("Colle l'adresse de ses conditions d'utilisation, ou le texte lui-même. La lecture prend en général une à deux minutes.", "Paste the address of its terms of use, or the text itself. Reading usually takes one to two minutes.")}</p>
        <p class="muted small">${L("Le texte déposé est conservé dans le registre de démonstration : n'y mets pas de document confidentiel.", "The text you submit is kept in the demo registry: do not submit a confidential document.")}</p>
      </div>
      <form class="pub-form" id="pub-form">
        <label>${L("Nom de l'outil", "Tool name")}<input name="tool" required maxlength="80" placeholder="${L("Par exemple : Perplexity", "For example: Perplexity")}"></label>
        <label>${L("Adresse des conditions d'utilisation", "Terms of use address")}<input name="url" type="url" placeholder="https://..."></label>
        <details><summary>${L("Ou coller le texte", "Or paste the text")}</summary><textarea name="text" rows="6" placeholder="${L("Colle ici le texte des conditions", "Paste the terms here")}"></textarea></details>
        <button class="btn" type="submit">${L("Lire ce texte", "Read this text")}</button>
        <p class="pub-err" role="alert" hidden></p>
      </form>
    </div></section>
    <section class="sec sec--navy pub-pro"><div class="wrap pub-pro__in">
      <div>
        <h2>${L("Tu choisis des outils d'IA pour une entreprise ?", "Choosing AI tools for a company?")}</h2>
        <p class="sec__lead">${L("Aucteva Pro lit le contrat au regard de l'usage prévu, prépare un avis d'autorisation à faire valider par un avocat et tient le registre des décisions.", "Aucteva Pro reads the contract against the intended use, prepares an authorisation opinion for a lawyer to validate and keeps the register of decisions.")}</p>
      </div>
      <div class="pub-pro__cta"><a class="btn btn--light btn--lg" href="/pro">${L("Découvrir Aucteva Pro", "Discover Aucteva Pro")}</a><a class="btn btn--outline-light btn--lg" href="/tarifs">${L("Voir les tarifs", "See pricing")}</a></div>
    </div></section>`, "", { zone: "public" });
  autoplayWhenVisible(root.querySelector(".pub-video video"));
  const mock = root.querySelector("#pub-mock");
  pubAsk(root.querySelector("#pub-ask"), (id) => mountPubMock(mock, id));
  mountPubMock(mock, "CX-2026-0064");
  root.querySelectorAll(".pub-tool").forEach(async (a) => {
    const slot = a.querySelector("[data-count]");
    try { const d = await getDossier(a.dataset.id); slot.innerHTML = d.statut === "termine" && d.resultat ? countsLine(countOf(findingsOf(d.resultat))) : L("Lecture en cours", "Being read"); } catch { slot.textContent = ""; }
  });
  const form = root.querySelector("#pub-form"), err = form.querySelector(".pub-err");
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const fd = new FormData(form), tool = String(fd.get("tool") || "").trim(), url = String(fd.get("url") || "").trim(), text = String(fd.get("text") || "").trim();
    const btn = form.querySelector("button"); err.hidden = true;
    if (!url && text.length < 400) { err.textContent = L("Indique une adresse, ou colle un texte d'au moins quelques paragraphes.", "Give an address, or paste a text of at least a few paragraphs."); err.hidden = false; return; }
    btn.disabled = true; btn.textContent = L("Récupération du texte", "Fetching the text");
    try { await newReading({ tool, url, text }); }
    catch (x) { err.textContent = x.message; err.hidden = false; btn.disabled = false; btn.textContent = L("Lire ce texte", "Read this text"); }
  });
}

// /lire/attente/ID : la lecture tourne, on attend le résultat.
let timer = null;
export const clearPublicTimers = () => { clearTimeout(timer); timer = null; };
export function renderPublicWait(root, id) {
  document.title = L("Lecture en cours | Aucteva", "Reading in progress | Aucteva");
  siteLayout(root, `
    <section class="pub-sec"><div class="wrap pub-wait">
      <a class="pub-back" href="/#outils">${L("Tous les outils", "All tools")}</a>
      <div class="pub-wait__mascot">${mascotSVG({ size: 200 })}</div>
      <h1>${L("Aucteva lit les conditions en entier", "Aucteva is reading the terms in full")}</h1>
      <p class="muted" id="w-state">${L("Le texte est en file d'attente.", "The text is queued.")}</p>
      <ol class="pub-steps">
        <li>${L("Lecture intégrale du texte", "Full reading of the text")}</li>
        <li>${L("Recherche de chaque citation, mot pour mot, dans le texte", "Each quote searched word for word in the text")}</li>
        <li>${L("Réponses en langage simple", "Answers in plain language")}</li>
      </ol>
      <p class="muted small">${L("Tu peux garder cette page ouverte : elle s'affichera toute seule dès que la lecture sera terminée, en général en une à deux minutes.", "You can keep this page open: it will show the result as soon as the reading is done, usually within one to two minutes.")}</p>
    </div></section>`, "outils", { zone: "public" });
  const state = root.querySelector("#w-state");
  const poll = async () => {
    try {
      const d = (await api(`/examens/${encodeURIComponent(id)}`)).dossier;
      if (d.statut === "termine") return go(`/lire/${id}`, { replace: true });
      if (d.statut === "erreur") { state.textContent = d.erreur || L("La lecture a échoué.", "The reading failed."); return; }
      state.textContent = d.statut === "en_cours" ? L("Le texte est en cours de lecture.", "The text is being read.") : L("Le texte est en file d'attente.", "The text is queued.");
    } catch (x) { state.textContent = x.message; }
    timer = setTimeout(poll, 4000);
  };
  poll();
}

// /lire/ID : la fiche d'un outil, question par question, avec le texte source à portée de clic.
export async function renderPublicTool(root, id) {
  siteLayout(root, `<section class="pub-sec"><div class="wrap"><p class="muted">${L("Chargement", "Loading")}</p></div></section>`, "outils", { zone: "public" });
  let d;
  try { d = await getDossier(id); } catch (x) { return siteLayout(root, `<section class="pub-sec"><div class="wrap"><a class="pub-back" href="/#outils">${L("Tous les outils", "All tools")}</a><h1>${L("Introuvable", "Not found")}</h1><p class="muted">${esc(x.message)}</p></div></section>`, "outils", { zone: "public" }); }
  if (d.statut !== "termine" || !d.resultat) return go(`/lire/attente/${id}`, { replace: true });
  const r = d.resultat, f = findingsOf(r), c = countOf(f), name = nameOf(id, d), lec = r.lecture || {};
  const cit = lec.citations || {};
  document.title = L(`Que disent les conditions d'utilisation de ${name} ? | Aucteva`, `What do ${name}'s terms of use say? | Aucteva`);
  const src = d.input?.source && /^https?:\/\//.test(d.input.source) ? d.input.source : null;
  const words = d.input?.contrat_mots;
  const sorted = [...f].sort((a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status) || QUESTIONS.findIndex((q) => q.topic === a.topic) - QUESTIONS.findIndex((q) => q.topic === b.topic));
  siteLayout(root, `
    <section class="pub-sec pub-tool-page"><div class="wrap">
      <a class="pub-back" href="/#outils">${L("Tous les outils", "All tools")}</a>
      <h1 class="pub-title">${logoImg(id, "pub-title__logo")}${esc(name)}</h1>
      <p class="pub-meta">${esc(docOf(id, d))}${words ? `, ${new Intl.NumberFormat(en() ? "en-GB" : "fr-FR").format(words)} ${L("mots lus en entier", "words read in full")}` : ""}${src ? `. <a href="${esc(src)}" target="_blank" rel="noopener">${L("Texte d'origine", "Original text")}</a>` : ""}</p>
      <div class="pub-summary">
        <p class="pub-counts">${countsLine(c)}</p>
        ${cit.total ? `<p class="muted">${L(`${cit.verifiees} citations sur ${cit.total} retrouvées mot pour mot dans le texte. Une citation introuvable est écartée avant d'arriver jusqu'à toi.`, `${cit.verifiees} of ${cit.total} quotes found word for word in the text. A quote that cannot be found is discarded before it reaches you.`)}</p>` : ""}
        <p class="pub-principle">${L("Sous chaque réponse, « Voir dans le texte » t'amène à la phrase exacte du contrat.", "Under each answer, \"See it in the text\" takes you to the exact sentence of the contract.")}</p>
      </div>
      <ol class="pub-qs">${sorted.map((x) => `
        <li class="pub-q pub-q--${(STATUS[x.status] || STATUS.absent).cls}" id="q-${x.topic}">
          <div class="pub-q__head"><h2>${esc(L(...x.q))}</h2>${tagHtml(x.status)}</div>
          ${x.note ? `<p class="pub-q__note">${esc(x.note)}</p>` : x.status === "absent" ? `<p class="pub-q__note">${L("Le texte ne dit rien sur ce point : impossible de savoir ce qui est fait.", "The text says nothing on this point: there is no way to know what is done.")}</p>` : ""}
          ${x.quote ? `<blockquote class="pub-quote" lang="${lec.langue === "anglais" ? "en" : "fr"}">${esc(x.quote)}</blockquote><button type="button" class="pub-see" data-see="${x.topic}">${L("Voir dans le texte", "See it in the text")}</button>` : ""}
          ${tipFor(x.topic, x.status) ? `<p class="pub-tip"><strong>${L("Voici ce que tu peux faire", "Here is what you can do")}</strong> ${esc(tipFor(x.topic, x.status))}</p>` : ""}
        </li>`).join("")}</ol>
      ${(lec.observations || []).length ? `<div class="pub-more"><h2>${L("À savoir aussi", "Also worth knowing")}</h2><ul>${lec.observations.slice(0, 5).map((o) => `<li>${esc(o)}</li>`).join("")}</ul></div>` : ""}
      <p class="muted small pub-disclaimer">${L("Aucteva aide à comprendre un texte ; ce n'est pas un conseil juridique. Les explications sont rédigées en français à partir du texte d'origine.", "Aucteva helps you understand a text; it is not legal advice. Explanations are written in French from the original text.")}</p>
    </div></section>
    <aside class="pub-drawer" id="pub-drawer" aria-hidden="true" aria-label="${L("Texte d'origine", "Original text")}">
      <div class="pub-drawer__bar"><strong>${esc(name)}, ${L("texte d'origine", "original text")}</strong><button type="button" class="btn btn--secondary btn--sm" data-close>${L("Fermer", "Close")}</button></div>
      <div class="pub-drawer__body doc" id="pub-src"><p class="muted" style="padding:20px">${L("Chargement du texte", "Loading the text")}</p></div>
    </aside>`, "outils", { zone: "public" });
  // Arrivée depuis la barre de l'accueil avec une question : on va droit à la réponse.
  const asked = new URLSearchParams(location.search).get("q");
  const target = asked && root.querySelector(`#q-${CSS.escape(asked)}`);
  if (target) { target.classList.add("is-asked"); requestAnimationFrame(() => target.scrollIntoView({ block: "start", behavior: "smooth" })); }
  const drawer = root.querySelector("#pub-drawer"), body = root.querySelector("#pub-src");
  let doc = null;
  const open = async (topic) => {
    drawer.classList.add("is-open"); drawer.setAttribute("aria-hidden", "false");
    if (!doc) {
      try {
        const texte = (await api(`/examens/${encodeURIComponent(id)}/contrat`)).texte;
        const folded = fold(texte);
        const ranges = f.filter((x) => x.quote).map((x) => { const at = locate(folded, x.quote); return at && { start: at[0], end: at[1], cls: (STATUS[x.status] || STATUS.absent).cite, key: x.topic }; });
        doc = renderDoc(texte, ranges);
        body.innerHTML = doc.html;
      } catch (x) { body.innerHTML = `<p class="pub-err" style="padding:20px">${esc(x.message)}</p>`; return; }
    }
    body.querySelectorAll(".cite.is-focus").forEach((m) => m.classList.remove("is-focus"));
    const anchor = doc.anchors.get(topic);
    const el = anchor && body.querySelector(`#${CSS.escape(anchor)}`);
    if (el) { body.querySelectorAll(`.cite[data-key="${CSS.escape(el.dataset.key)}"]`).forEach((m) => m.classList.add("is-focus")); requestAnimationFrame(() => scrollWithin(body, el, 120)); }
  };
  const close = () => { drawer.classList.remove("is-open"); drawer.setAttribute("aria-hidden", "true"); };
  root.querySelectorAll("[data-see]").forEach((b) => b.addEventListener("click", () => open(b.dataset.see)));
  drawer.querySelector("[data-close]").addEventListener("click", close);
  document.addEventListener("keydown", function onKey(e) { if (!document.body.contains(drawer)) return document.removeEventListener("keydown", onKey); if (e.key === "Escape") close(); });
}

// /tarifs : trois cartes de prix. Aucun montant inventé pour les offres payantes : elles sont sur devis.
const CHECK = `<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M5 10.5l3.2 3.2L15 7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
export function renderPricing(root) {
  document.title = L("Combien coûte Aucteva ? Les tarifs | Aucteva", "How much does Aucteva cost? Pricing | Aucteva");
  const plan = ({ name, who, price, unit, cta, items, featured, badge }) => `
    <article class="plan${featured ? " plan--featured" : ""}">
      ${badge ? `<span class="plan__badge">${badge}</span>` : ""}
      <h2 class="plan__name">${name}</h2>
      <p class="plan__who">${who}</p>
      <p class="plan__price">${price}</p>
      <p class="plan__unit">${unit}</p>
      ${cta}
      <ul class="plan__list">${items.map((i) => `<li>${CHECK}<span>${i}</span></li>`).join("")}</ul>
    </article>`;
  siteLayout(root, `
    <section class="phero pub-pricing-hero"><div class="wrap">
      <h1>${L("Aucteva reste gratuit pour les particuliers grâce aux organisations qui le financent", "Aucteva stays free for individuals, funded by the organisations that use it")}</h1>
      <p class="phero__lead">${L("Les conditions d'un outil ne sont lues qu'une fois, puis la lecture sert à tout le monde. Une lecture ne coûte donc presque rien dès que des milliers de personnes la consultent.", "A tool's terms are read only once, and the reading then serves everyone. Each reading therefore costs almost nothing once thousands of people consult it.")}</p>
    </div></section>
    <section class="pub-sec pub-sec--alt pub-pricing"><div class="wrap">
      <div class="plans">
        ${plan({ name: "Aucteva Free", who: L("Particuliers, étudiants, familles", "Individuals, students, families"), price: "0 €", unit: L("pour toujours, sans inscription", "forever, no sign-up"), cta: `<a class="btn btn--secondary plan__cta" href="/#outils">${L("Choisir un outil", "Pick a tool")}</a>`, items: [
          L("La bibliothèque des outils d'IA déjà lus", "The library of AI tools already read"),
          L("La lecture de tout autre outil, dans une limite quotidienne", "Reading of any other tool, within a daily limit"),
          L("Des réponses simples, chacune appuyée sur la phrase exacte du contrat", "Plain answers, each backed by the exact sentence of the contract"),
          L("Le texte d'origine surligné, pour vérifier soi-même", "The original text highlighted, to check for yourself"),
          L("Des conseils concrets pour se protéger", "Practical tips to protect yourself"),
        ] })}
        ${plan({ name: "Aucteva Pro", who: L("Entreprises, cabinets, administrations", "Companies, law firms, public bodies"), price: L("Sur devis", "On quote"), unit: L("selon le nombre d'outils examinés", "depending on the number of tools reviewed"), featured: true, cta: `<a class="btn btn--light plan__cta" href="/pro">${L("Découvrir Aucteva Pro", "Discover Aucteva Pro")}</a>`, items: [
          L("Tout ce que comprend l'offre gratuite", "Everything in the free plan"),
          L("Une analyse du contrat au regard de l'usage prévu et des données concernées", "Contract analysis against the intended use and the data involved"),
          L("Un avis d'autorisation, un niveau de vigilance et l'avenant type", "An authorisation opinion, a vigilance level and a model amendment"),
          L("La validation par un avocat et la décision d'utilisation, tracées", "Lawyer validation and the usage decision, both recorded"),
          L("Le registre des outils autorisés et le connecteur pour les assistants d'IA", "The register of authorised tools and the connector for AI assistants"),
        ] })}
        ${plan({ name: L("Écoles et associations", "Schools and associations"), who: L("Universités, lycées, associations", "Universities, schools, associations"), price: L("Sur devis", "On quote"), unit: L("ateliers et licence pour un campus", "workshops and a campus licence"), cta: `<a class="btn btn--secondary plan__cta" href="/#outils">${L("Voir la bibliothèque", "See the library")}</a>`, items: [
          L("Tout ce que comprend l'offre gratuite", "Everything in the free plan"),
          L("Des ateliers « Lis avant d'accepter » avec votre public", "\"Read before you accept\" workshops with your public"),
          L("Les outils utilisés par vos membres, lus en priorité", "The tools your members use, read first"),
          L("Des supports prêts à diffuser", "Ready-to-share materials"),
        ] })}
      </div>
      <p class="small muted pub-plans-note">${L("Aucteva aide à comprendre un texte ; ce n'est pas un conseil juridique. Dans l'offre Pro, l'avis est validé par un avocat.", "Aucteva helps you understand a text; it is not legal advice. In the Pro plan, the opinion is validated by a lawyer.")}</p>
    </div></section>`, "tarifs", { zone: "public" });
}

// ───────── Conversation grand public (/chat/ID)
// Annuaire des outils hors bibliothèque dont les conditions sont lisibles en ligne : le site les récupère tout seul.
const DIRECTORY = [
  { names: ["claude", "anthropic"], name: "Claude", urls: ["https://www.anthropic.com/legal/consumer-terms", "https://www.anthropic.com/legal/privacy"] },
  { names: ["perplexity"], name: "Perplexity", urls: ["https://www.perplexity.ai/hub/legal/terms-of-service", "https://www.perplexity.ai/hub/legal/privacy-policy"] },
  { names: ["copilot", "bing chat"], name: "Microsoft Copilot", urls: ["https://www.microsoft.com/en-us/microsoft-copilot/for-individuals/termsofuse"] },
];
// Documents complémentaires pour des outils de la bibliothèque (politique de confidentialité).
const EXTRA = { "CX-2026-0064": ["https://openai.com/policies/eu-privacy-policy/"] };
const findDir = (text) => { const s = ` ${text.toLowerCase()} `; return DIRECTORY.find((d) => d.names.some((n) => s.includes(n))) || null; };

// Réunit les documents à joindre au message : fichier, adresse collée, outil de la bibliothèque, outil de l'annuaire.
async function gatherPieces(text, files, already = []) {
  const have = new Set(already.map((p) => p.nom));
  const out = [...files];
  const add = (p) => { if (p.texte && !have.has(p.nom)) { out.push(p); have.add(p.nom); } };
  const fetchUrl = async (u) => { try { const x = await api("/extraction", { url: u }); add({ nom: x.titre || u, texte: x.texte }); } catch { /* page illisible : on continue sans */ } };
  const url = (text.match(/https?:\/\/\S+/) || [])[0];
  if (url) await fetchUrl(url);
  const id = findTool(text);
  if (id) {
    const it = CURATED.get(id);
    try { const { texte } = await api(`/examens/${id}/contrat`); add({ nom: `${it.name}, ${L(...it.doc)}`, texte }); } catch { /* ignoré */ }
    for (const u of EXTRA[id] || []) await fetchUrl(u);
  } else {
    const dir = findDir(text);
    if (dir) for (const u of dir.urls) await fetchUrl(u);
  }
  return { pieces: out, libId: id };
}

// Démarre une conversation grand public avec la première question.
async function startPublicChat(text, files) {
  const { conversation } = await api("/conversations", { mode: "public" });
  const { pieces } = await gatherPieces(text, files);
  await api(`/conversations/${conversation.id}/messages`, { text, pieces, chercher: !pieces.length });
  go(`/chat/${conversation.id}`);
}

let chatTimer = null;
export const clearChatTimers = () => { clearTimeout(chatTimer); chatTimer = null; stopWaitTicker(); };
const paras = (t) => String(t || "").split(/\n+/).filter(Boolean).map((x) => `<p>${esc(x)}</p>`).join("");
function bubble(m) {
  if (m.role === "user") return `<div class="cmsg cmsg--user"><div class="cmsg__b">${paras(m.text)}${(m.pieces || []).length ? `<div class="cmsg__docs">${m.pieces.map((p) => p.url ? `<a href="${esc(p.url)}" target="_blank" rel="noopener" title="${esc(p.url)}">${p.trouve ? `${L("Trouvé en ligne", "Found online")} : ` : ""}${esc(p.nom)}</a>` : `<span>${esc(p.nom)}</span>`).join("")}</div>` : ""}</div></div>`;
  const lib = m.outil ? findTool(m.outil) : null;
  return `<div class="cmsg cmsg--bot"><div class="cmsg__av">${MARKI}</div><div class="cmsg__b">
    ${paras(m.text)}
    ${(m.citations || []).map((c) => `<blockquote class="cmsg__q">${esc(c.texte)}<span class="cmsg__src">${L("Phrase retrouvée mot pour mot dans", "Sentence found word for word in")} ${esc(c.piece)}</span></blockquote>`).join("")}
    ${m.conseil ? `<p class="cmsg__tip"><strong>${L("Voici ce que tu peux faire", "Here is what you can do")}</strong>${esc(m.conseil)}</p>` : ""}
    ${lib ? `<p class="cmsg__more"><a href="/lire/${lib}">${L(`Voir la fiche complète de ${CURATED.get(lib).name}`, `See the full ${CURATED.get(lib).name} page`)}</a></p>` : ""}
  </div></div>`;
}
const MARKI = `<svg viewBox="244 297 356 245" aria-hidden="true"><path fill="#fff" d="M247.2 539 L387 300 L457 300 L529.8 424.5 L459.8 424.5 L422 359.8 L317.2 539 Z M549.1 457.5 L596.8 539 L526.8 539 L500.8 494.6 Z"/><path fill="#FFC629" d="M374 482.5 L391 457 L428 493 L484 444.2 L535 444.2 L428 539 Z"/></svg>`;

export function renderPublicChat(root, id) {
  document.title = L("Ta question | Aucteva", "Your question | Aucteva");
  siteLayout(root, `
    <section class="pub-chat"><div class="wrap pub-chat__in">
      <a class="pub-back" href="/">${L("Nouvelle question", "New question")}</a>
      <div class="pub-chat__thread" id="thread" aria-live="polite"><p class="muted">${L("Chargement", "Loading")}</p></div>
      <form class="ask pub-chat__form" id="chat-form" novalidate>
        <div class="ask__pieces"></div>
        <div class="ask__row">
          <label class="ask__icon" for="cf-f" title="${L("Joindre les conditions (PDF, Word, texte)", "Attach the terms (PDF, Word, text)")}">${ICON.clip}<span class="sr-only">${L("Joindre un fichier", "Attach a file")}</span></label>
          <input type="file" id="cf-f" accept=".pdf,.docx,.txt,.md,application/pdf,text/plain,text/markdown,application/vnd.openxmlformats-officedocument.wordprocessingml.document">
          <textarea class="ask__input" id="cf-i" rows="1" placeholder="${L("Pose une autre question, ou colle l'adresse des conditions d'un outil", "Ask another question, or paste the address of a tool's terms")}" aria-label="${L("Ta question", "Your question")}"></textarea>
          <button type="submit" class="ask__send" aria-label="${L("Envoyer", "Send")}">${ICON.send}</button>
        </div>
      </form>
      <p class="small muted pub-chat__note">${L("Aucteva répond à partir des conditions de l'outil et ne garde que les citations retrouvées mot pour mot. Ce n'est pas un conseil juridique.", "Aucteva answers from the tool's terms and keeps only quotes found word for word. This is not legal advice.")}</p>
    </div></section>`, "", { zone: "public" });
  const thread = root.querySelector("#thread"), form = root.querySelector("#chat-form"), input = form.querySelector("textarea"), send = form.querySelector(".ask__send"), piecesEl = form.querySelector(".ask__pieces");
  const files = [];
  let conv = null, since = 0;
  const paintFiles = () => { piecesEl.innerHTML = files.map((p, i) => `<span class="chip">${esc(p.nom)} <button type="button" data-rm="${i}" aria-label="${L("Retirer", "Remove")}">×</button></span>`).join(""); piecesEl.querySelectorAll("[data-rm]").forEach((b) => b.addEventListener("click", () => { files.splice(Number(b.dataset.rm), 1); paintFiles(); })); };
  const paint = () => {
    const waiting = conv.statut === "en_attente" || conv.statut === "en_cours";
    const lastUser = [...conv.messages].reverse().find((m) => m.role === "user");
    const searched = !!(conv.recherche && lastUser && conv.recherche.at >= lastUser.at);
    const wait = waiting ? waitHTML({ mascot: true, phase: conv.phase, reading: conv.pieces.length > 0, searched, started: searched && conv.phase === "reponse" ? conv.recherche.at : lastUser?.at }) : "";
    thread.innerHTML = conv.messages.map(bubble).join("") + (waiting ? `<div class="cmsg cmsg--bot"><div class="cmsg__av">${MARKI}</div><div class="cmsg__b">${wait}</div></div>` : "")
      + (conv.statut === "erreur" ? `<p class="pub-err">${L("La réponse n'a pas pu être préparée. Renvoie ta question pour réessayer.", "The answer could not be prepared. Send your question again to retry.")}</p>` : "");
    send.disabled = waiting; form.classList.toggle("is-busy", waiting);
    if (waiting) startWaitTicker();
    if (conv.messages.length > since) { since = conv.messages.length; requestAnimationFrame(() => thread.lastElementChild?.scrollIntoView({ block: "end", behavior: "smooth" })); }
  };
  const load = async () => {
    try { conv = (await api(`/conversations/${encodeURIComponent(id)}`)).conversation; paint(); }
    catch (x) { thread.innerHTML = `<p class="pub-err">${esc(x.message)}</p>`; return; }
    if (conv.statut === "en_attente" || conv.statut === "en_cours") chatTimer = setTimeout(load, 2500);
  };
  load();
  input.addEventListener("input", () => { input.style.height = "auto"; input.style.height = `${Math.min(160, input.scrollHeight)}px`; });
  input.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); form.requestSubmit(); } });
  form.querySelector('input[type="file"]').addEventListener("change", async (e) => { const f = e.target.files[0]; e.target.value = ""; if (!f) return; try { const { texte } = await readFile(f); files.splice(0, files.length, { nom: f.name, texte }); paintFiles(); } catch (x) { toast(x.message, "err"); } });
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text && !files.length) return input.focus();
    send.disabled = true;
    try {
      const { pieces, libId } = await gatherPieces(text, files.splice(0), conv ? conv.pieces : []);
      paintFiles();
      // Aucun document joint par le site : le serveur cherche les conditions en ligne si la question parle d'un nouvel outil.
      const chercher = !pieces.length && !libId && !findDir(text);
      conv = (await api(`/conversations/${encodeURIComponent(id)}/messages`, { text: text || L("Voici le document.", "Here is the document."), pieces, chercher })).conversation;
      input.value = ""; input.style.height = "auto"; paint(); clearChatTimers(); chatTimer = setTimeout(load, 2500);
    } catch (x) { toast(x.message, "err"); send.disabled = false; }
  });
}
