// Aucteva pour tous (/lire) : ce que l'on accepte vraiment en utilisant un outil d'IA, en langage simple.
// Chaque réponse s'appuie sur la citation exacte, retrouvée mot pour mot dans le texte, que l'on peut vérifier soi-même.
// Les statuts viennent de la lecture du contrat (vérifiée par le serveur) ; les conseils sont fixes, écrits à la main, par sujet et par statut.
import { getLang, t } from "./i18n.js";
import { api, esc, go } from "./ui.js";
import { TOPICS } from "./engine.js";
import { fold, locate, renderDoc, scrollWithin } from "./doc.js";
import { siteLayout } from "./site.js";

const en = () => getLang() === "en";
const L = (fr, eng) => (en() ? eng : fr);

// Bibliothèque : contrats déjà lus. Le nom affiché est celui que les gens connaissent, le type de document est dit honnêtement.
export const LIBRARY = [
  { group: ["Assistants et chatbots", "Assistants and chatbots"], items: [
    { id: "CX-2026-0064", name: "ChatGPT", doc: ["Conditions d'utilisation pour l'Europe", "Europe Terms of Use"] },
    { id: "CX-2026-0065", name: "Gemini", doc: ["Centre de confidentialité des applis Gemini", "Gemini Apps Privacy Hub"] },
    { id: "CX-2026-0066", name: "Snapchat et My AI", doc: ["Conditions d'utilisation", "Terms of Service"] },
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

// /lire : la promesse, la bibliothèque, la lecture d'un autre outil.
export function renderPublic(root) {
  document.title = L("Aucteva pour tous : ce que tu acceptes vraiment en utilisant une IA", "Aucteva for everyone: what you really accept when you use an AI");
  siteLayout(root, `
    <section class="phero pub-hero"><div class="wrap">
      <div class="kicker">${L("Aucteva pour tous, gratuit", "Aucteva for everyone, free")}</div>
      <h1>${L("Ce que tu acceptes vraiment en utilisant une IA", "What you really accept when you use an AI")}</h1>
      <p class="phero__lead">${L("Aucteva lit en entier les conditions d'utilisation des outils d'IA et répond en langage simple. Chaque réponse renvoie à la phrase exacte du texte, pour que tu vérifies au lieu de nous croire sur parole.", "Aucteva reads the full terms of use of AI tools and answers in plain language. Every answer points to the exact sentence in the text, so you can check it instead of taking our word for it.")}</p>
    </div></section>
    <section class="pub-sec" id="outils"><div class="wrap">
      <div class="pub-head"><h2>${L("Choisis un outil", "Pick a tool")}</h2><p class="muted">${L("Ces textes ont déjà été lus. Les chiffres comptent les points à risque et les points flous relevés dans chaque texte.", "These texts have already been read. The figures count the risky and unclear points found in each text.")}</p></div>
      ${LIBRARY.map((g) => `
        <h3 class="pub-group">${L(...g.group)}</h3>
        <div class="pub-grid">${g.items.map((x) => `
          <a class="pub-tool" href="/lire/${x.id}" data-id="${x.id}">
            <span class="pub-tool__name">${esc(x.name)}</span>
            <span class="pub-tool__doc">${esc(L(...x.doc))}</span>
            <span class="pub-tool__count" data-count>${L("Chargement", "Loading")}</span>
          </a>`).join("")}</div>`).join("")}
    </div></section>
    <section class="pub-sec pub-sec--alt" id="lire-autre"><div class="wrap pub-new">
      <div>
        <h2>${L("Un autre outil ?", "Another tool?")}</h2>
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
      <div class="pub-pro__cta"><a class="btn btn--light btn--lg" href="/pro">${L("Découvrir Aucteva Pro", "Discover Aucteva Pro")}</a><a class="btn btn--outline-light btn--lg" href="/tarifs">${L("Comparer les offres", "Compare plans")}</a></div>
    </div></section>`, "", { zone: "public" });
  // Compteurs de la bibliothèque, remplis au fil de l'eau.
  root.querySelectorAll(".pub-tool").forEach(async (a) => {
    const slot = a.querySelector("[data-count]");
    try {
      const d = await getDossier(a.dataset.id);
      if (d.statut !== "termine" || !d.resultat) { slot.textContent = L("Lecture en cours", "Being read"); return; }
      slot.innerHTML = countsLine(countOf(findingsOf(d.resultat)));
    } catch { slot.textContent = ""; }
  });
  const form = root.querySelector("#pub-form"), err = form.querySelector(".pub-err");
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = new FormData(form), tool = String(f.get("tool") || "").trim(), url = String(f.get("url") || "").trim();
    let text = String(f.get("text") || "").trim();
    const btn = form.querySelector("button"); err.hidden = true;
    if (!url && text.length < 400) { err.textContent = L("Indique une adresse, ou colle un texte d'au moins quelques paragraphes.", "Give an address, or paste a text of at least a few paragraphs."); err.hidden = false; return; }
    btn.disabled = true; btn.textContent = L("Récupération du texte", "Fetching the text");
    try {
      let source = L("Texte collé", "Pasted text");
      if (!text) { const x = await api("/extraction", { url }); text = x.texte; source = x.url || url; }
      btn.textContent = L("Envoi", "Sending");
      const r = await api("/examens", { tool, vendor: tool, category: "chatbot", useCase: "Usage personnel par un particulier ou un étudiant : questions de la vie courante, aide aux devoirs, rédaction, conseils. L'utilisateur peut y confier des informations personnelles sur lui-même.", dataTypes: [], contract: text, source, mode: "claude" });
      go(`/lire/attente/${r.dossier.id}`);
    } catch (x) { err.textContent = x.message; err.hidden = false; btn.disabled = false; btn.textContent = L("Lire ce texte", "Read this text"); }
  });
}

// /lire/attente/ID : la lecture tourne, on attend le résultat.
let timer = null;
export const clearPublicTimers = () => { clearTimeout(timer); timer = null; };
export function renderPublicWait(root, id) {
  document.title = L("Lecture en cours, Aucteva", "Reading, Aucteva");
  siteLayout(root, `
    <section class="pub-sec"><div class="wrap pub-wait">
      <a class="pub-back" href="/#outils">${L("Tous les outils", "All tools")}</a>
      <h1>${L("Lecture du texte en cours", "Reading the text")}</h1>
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
  document.title = L(`${name} : ce que tu acceptes, Aucteva`, `${name}: what you accept, Aucteva`);
  const src = d.input?.source && /^https?:\/\//.test(d.input.source) ? d.input.source : null;
  const words = d.input?.contrat_mots;
  const sorted = [...f].sort((a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status) || QUESTIONS.findIndex((q) => q.topic === a.topic) - QUESTIONS.findIndex((q) => q.topic === b.topic));
  siteLayout(root, `
    <section class="pub-sec pub-tool-page"><div class="wrap">
      <a class="pub-back" href="/#outils">${L("Tous les outils", "All tools")}</a>
      <h1 class="pub-title">${esc(name)}</h1>
      <p class="pub-meta">${esc(docOf(id, d))}${words ? `, ${new Intl.NumberFormat(en() ? "en-GB" : "fr-FR").format(words)} ${L("mots lus en entier", "words read in full")}` : ""}${src ? `. <a href="${esc(src)}" target="_blank" rel="noopener">${L("Texte d'origine", "Original text")}</a>` : ""}</p>
      <div class="pub-summary">
        <p class="pub-counts">${countsLine(c)}</p>
        ${cit.total ? `<p class="muted">${L(`${cit.verifiees} citations sur ${cit.total} retrouvées mot pour mot dans le texte. Une citation introuvable est écartée avant d'arriver jusqu'à toi.`, `${cit.verifiees} of ${cit.total} quotes found word for word in the text. A quote that cannot be found is discarded before it reaches you.`)}</p>` : ""}
        <p class="pub-principle">${L("Ne nous crois pas sur parole : sous chaque réponse, « Voir dans le texte » t'amène à la phrase exacte du contrat.", "Don't take our word for it: under each answer, \"See it in the text\" takes you to the exact sentence of the contract.")}</p>
      </div>
      <ol class="pub-qs">${sorted.map((x) => `
        <li class="pub-q pub-q--${(STATUS[x.status] || STATUS.absent).cls}">
          <div class="pub-q__head"><h2>${esc(L(...x.q))}</h2>${tagHtml(x.status)}</div>
          ${x.note ? `<p class="pub-q__note">${esc(x.note)}</p>` : x.status === "absent" ? `<p class="pub-q__note">${L("Le texte ne dit rien sur ce point : impossible de savoir ce qui est fait.", "The text says nothing on this point: there is no way to know what is done.")}</p>` : ""}
          ${x.quote ? `<blockquote class="pub-quote" lang="${lec.langue === "anglais" ? "en" : "fr"}">${esc(x.quote)}</blockquote><button type="button" class="pub-see" data-see="${x.topic}">${L("Voir dans le texte", "See it in the text")}</button>` : ""}
          ${tipFor(x.topic, x.status) ? `<p class="pub-tip"><strong>${L("Ce que tu peux faire", "What you can do")}</strong> ${esc(tipFor(x.topic, x.status))}</p>` : ""}
        </li>`).join("")}</ol>
      ${(lec.observations || []).length ? `<div class="pub-more"><h2>${L("À savoir aussi", "Also worth knowing")}</h2><ul>${lec.observations.slice(0, 5).map((o) => `<li>${esc(o)}</li>`).join("")}</ul></div>` : ""}
      <p class="muted small pub-disclaimer">${L("Aucteva aide à comprendre un texte ; ce n'est pas un conseil juridique. Les explications sont rédigées en français à partir du texte d'origine.", "Aucteva helps you understand a text; it is not legal advice. Explanations are written in French from the original text.")}</p>
    </div></section>
    <aside class="pub-drawer" id="pub-drawer" aria-hidden="true" aria-label="${L("Texte d'origine", "Original text")}">
      <div class="pub-drawer__bar"><strong>${esc(name)}, ${L("texte d'origine", "original text")}</strong><button type="button" class="btn btn--secondary btn--sm" data-close>${L("Fermer", "Close")}</button></div>
      <div class="pub-drawer__body doc" id="pub-src"><p class="muted" style="padding:20px">${L("Chargement du texte", "Loading the text")}</p></div>
    </aside>`, "outils", { zone: "public" });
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

// /tarifs : l'offre gratuite à côté de l'offre Pro. Aucun prix inventé : l'offre Pro est sur demande.
export function renderPricing(root) {
  document.title = L("Tarifs, Aucteva", "Pricing, Aucteva");
  const col = (name, price, sub, items, cta) => `
    <div class="pub-plan">
      <h2>${name}</h2>
      <p class="pub-plan__price">${price}</p>
      <p class="muted">${sub}</p>
      <ul>${items.map((i) => `<li>${i}</li>`).join("")}</ul>
      ${cta}
    </div>`;
  siteLayout(root, `
    <section class="phero"><div class="wrap">
      <div class="kicker">${L("Tarifs", "Pricing")}</div>
      <h1>${L("Gratuit pour chacun, payant pour les entreprises", "Free for everyone, paid for by companies")}</h1>
      <p class="phero__lead">${L("Les conditions d'un outil ne sont lues qu'une fois, puis servent à tout le monde. Les abonnements des entreprises financent la version gratuite.", "A tool's terms are read only once, then serve everyone. Company subscriptions pay for the free version.")}</p>
    </div></section>
    <section class="pub-sec"><div class="wrap pub-plans">
      ${col(L("Aucteva pour tous", "Aucteva for everyone"), L("Gratuit", "Free"), L("Pour les particuliers, les étudiants et les associations.", "For individuals, students and associations."), [
        L("La bibliothèque des outils d'IA déjà lus", "The library of AI tools already read"),
        L("La lecture de tout autre outil à partir de ses conditions, dans une limite quotidienne", "Reading of any other tool from its terms, within a daily limit"),
        L("Des réponses en langage simple, chacune appuyée sur la citation exacte du texte", "Plain-language answers, each backed by the exact quote from the text"),
        L("Le texte d'origine surligné, pour vérifier soi-même", "The original text highlighted, to check for yourself"),
        L("Des conseils concrets pour se protéger", "Practical tips to protect yourself"),
      ], `<a class="btn" href="/#outils">${L("Choisir un outil", "Pick a tool")}</a>`)}
      ${col("Aucteva Pro", L("Sur demande", "On request"), L("Pour les entreprises, les cabinets et les administrations.", "For companies, law firms and public bodies."), [
        L("Tout ce que comprend la version gratuite", "Everything in the free version"),
        L("Une analyse du contrat au regard de l'usage prévu et des données concernées", "Contract analysis against the intended use and the data involved"),
        L("Un avis d'autorisation et un niveau de vigilance, avec les conditions et l'avenant type", "An authorisation opinion and a vigilance level, with conditions and a model amendment"),
        L("La validation par un avocat et la décision d'utilisation, tracées", "Lawyer validation and the usage decision, both recorded"),
        L("Le registre des outils autorisés et le connecteur pour les assistants d'IA", "The register of authorised tools and the connector for AI assistants"),
      ], `<a class="btn" href="/pro">${L("Découvrir Aucteva Pro", "Discover Aucteva Pro")}</a> <a class="btn btn--secondary" href="/demo">${t("nav.demo")}</a>`)}
    </div></section>`, "tarifs", { zone: "public" });
}
