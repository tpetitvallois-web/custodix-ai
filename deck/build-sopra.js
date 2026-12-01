// Deck Sopra Steria International Student Challenge 2026-2027 : même gabarit que le deck KPMG (build.js), adapté à Aucteva pour tous.
// 6 slides en anglais demandées par la FAQ : idée, lien au thème, innovation, technologies, business plan, impact sociétal.
// NODE_PATH=$PWD/node_modules PPTX_SKILL=<dossier du skill pptx> node build-sopra.js, puis soffice en PDF.
// Gabarit de cabinet : kicker + titre, navigation des sections en haut à droite, bandeau de pied avec logotype et numéro.
// Formats : tableaux à filets, paragraphes à intertitres, encadrés, grille, captures de la démonstration, bouton vers la démo.
// Aucune frise, aucune liste à puces ou à tirets, aucune icône. Un seul accent bleu nuit, pastilles sobres pour les trois issues.
//   aucteva-oral.pptx    : 8 slides + 3 annexes (demi-finale)
//   aucteva-agorize.pptx : 5 slides (limite du formulaire, business plan inclus)
// NODE_PATH=$PWD/node_modules PPTX_SKILL=… node build.js
const pptxgen = require("pptxgenjs");
const fs = require("fs");
const { applyTheme } = require(process.env.PPTX_SKILL + "/scripts/apply_theme.js");

const BRAND = "Aucteva";
// Charte Aucteva sur le modèle GERERSEUL : pétrole nuit (fonds, titres), pétrole (action), jaune surligneur (accent unique), brume (fonds doux).
const PAPER = "FFFFFF", INK = "0E2A36", MUTED = "5A707A", LINE = "DCE7EB", NAVY = "00425C", SOFT = "E8F4F7", GREY = "8FA3AB", PETROLE = "0077A3", ACCENT = "FFC629";
const GREEN = "2E5E3F", AMBER = "9A6B1E", BRICK = "8E3B2F";
const SERIF = "Montserrat ExtraBold", BODY = "Montserrat", SEMI = "Montserrat SemiBold";
const THEME = { name: BRAND, headFontFace: SERIF, bodyFontFace: BODY, colors: { dk1: INK, lt1: PAPER, dk2: MUTED, lt2: SOFT, accent1: NAVY, accent2: MUTED, accent3: LINE, accent4: GREEN, accent5: AMBER, accent6: BRICK, hlink: NAVY, folHlink: MUTED } };
const W = 13.33, H = 7.5, M = 1.0, CW = W - 2 * M, TOP = 1.72, BOT = 6.5;
const DEMO_URL = process.env.DEMO_URL || "aucteva.pages.dev";
const FOOT_LINE = "Student project, Sopra Steria Student Challenge 2026-2027. Live at aucteva.pages.dev, tested on 37 real AI-tool contracts.";
const FOOT_RIGHT = "What you really accept when you use an AI";
const HREF = "https://" + DEMO_URL + "/";
const RATIO = 2560 / 1500; // toutes les captures
const positions = {}; // positions du bouton, pour le PPTX en images

function makeDeck(fileName, slides, title, sections) {
  const pres = new pptxgen();
  pres.layout = "LAYOUT_WIDE";
  pres.theme = { headFontFace: SERIF, bodyFontFace: BODY };
  pres.author = "Céline Lin, Tom Petit Vallois";
  pres.lang = "en-GB";
  pres.title = title;
  pres.defineSlideMaster({ title: "PAPER", background: { color: PAPER } });

  const T = (s, text, o = {}) => s.addText(text, Object.assign({ isTextBox: true, margin: 0, fontFace: BODY, fontSize: 14, color: INK, valign: "top" }, o));
  const rule = (s, x, y, w, color = LINE, pt = 0.75) => s.addShape(pres.ShapeType.line, { x, y, w, h: 0, line: { color, width: pt } });
  const dot = (s, x, y, color, d = 0.13) => s.addShape(pres.ShapeType.ellipse, { x, y, w: d, h: d, fill: { color }, line: { color, width: 0 } });
  // En-tête : kicker, titre, navigation des sections (section active en bleu nuit).
  const H2 = (s, text, kicker, section) => {
    if (kicker) T(s, kicker, { x: M, y: 0.5, w: 7, h: 0.25, fontFace: BODY, bold: true, fontSize: 11, color: PETROLE });
    T(s, text, { x: M, y: 0.74, w: CW - 0.2, h: 0.9, fontFace: BODY, bold: true, fontSize: 23, color: NAVY, lineSpacingMultiple: 1.1 });
    if (section && sections) {
      const runs = [];
      sections.forEach((name, i) => {
        const active = name === section;
        runs.push({ text: name.toUpperCase(), options: { color: active ? PETROLE : GREY, fontFace: active ? SEMI : BODY, fontSize: 7.5, charSpacing: 0.6 } });
        if (i < sections.length - 1) runs.push({ text: "  |  ", options: { color: "C4C6CA", fontSize: 7.5 } });
      });
      s.addText(runs, { x: W - M - 8.5, y: 0.18, w: 8.5, h: 0.25, isTextBox: true, margin: 0, align: "right", valign: "top" });
    }
  };
  const COL = (s, text, x, y, w) => { T(s, text, { x, y, w, h: 0.28, fontFace: BODY, bold: true, fontSize: 13, color: NAVY }); rule(s, x, y + 0.33, w, NAVY, 1); };
  const foot = (s, note, n) => {
    if (note) T(s, note, { x: M, y: 6.62, w: CW - 1.5, h: 0.28, fontSize: 8.5, color: MUTED });
    rule(s, M, 6.98, CW, LINE, 0.75);
    T(s, BRAND, { x: M, y: 7.08, w: 1.6, h: 0.3, fontFace: BODY, bold: true, fontSize: 13, color: INK });
    T(s, FOOT_LINE, { x: M + 1.7, y: 7.13, w: 7.6, h: 0.25, fontSize: 6.5, color: GREY });
    if (n) {
      T(s, FOOT_RIGHT, { x: W - M - 3.0, y: 7.13, w: 2.3, h: 0.25, fontSize: 6.5, color: GREY, align: "right" });
      s.addShape(pres.ShapeType.line, { x: W - M - 0.58, y: 7.08, w: 0, h: 0.3, line: { color: LINE, width: 0.75 } });
      T(s, String(n), { x: W - M - 0.5, y: 7.1, w: 0.5, h: 0.28, fontSize: 9, color: INK, align: "right", valign: "middle" });
    }
  };
  const LEAD = (s, text, x, y, w, h, o = {}) => T(s, text, Object.assign({ x, y, w, h, fontSize: 15, lineSpacingMultiple: 1.3 }, o));
  const P = (s, text, x, y, w, h, o = {}) => T(s, text, Object.assign({ x, y, w, h, fontSize: 11.5, color: MUTED, lineSpacingMultiple: 1.3 }, o));
  // Paragraphes à intertitres, dans un seul bloc.
  const paras = (s, x, y, w, h, items, { size = 12, gap = 7 } = {}) => {
    const runs = [];
    items.forEach(([t, d], i) => {
      runs.push({ text: t, options: { fontFace: BODY, bold: true, fontSize: size, color: INK, breakLine: true } });
      runs.push({ text: d, options: { fontFace: BODY, fontSize: size - 1, color: MUTED, breakLine: i < items.length - 1, paraSpaceAfter: gap } });
    });
    s.addText(runs, { x, y, w, h, isTextBox: true, margin: 0, valign: "top", lineSpacingMultiple: 1.25 });
  };
  // Tableau à filets : en-tête bleu nuit, lignes séparées par un filet gris.
  const table = (s, x, y, w, colW, header, rows, { size = 10.5, headSize = 9.5, rowH } = {}) => {
    const bb = (c, pt) => [{ type: "none" }, { type: "none" }, { type: "solid", pt, color: c }, { type: "none" }];
    const head = header.map((t) => ({ text: t, options: { fontFace: BODY, bold: true, fontSize: headSize, color: NAVY, border: bb(NAVY, 1), fill: { color: PAPER } } }));
    const body = rows.map((r) => r.map((c, j) => {
      const runs = typeof c === "string" ? [{ text: c }] : c;
      return { text: runs.map((rn) => ({ text: rn.text, options: Object.assign({ fontFace: j === 0 ? SEMI : BODY, fontSize: size, color: j === 0 ? INK : MUTED }, rn.options || {}) })), options: { border: bb(LINE, 0.75), fill: { color: PAPER } } };
    }));
    const opts = { x, y, w, colW, margin: [0.05, 0.06, 0.05, 0.02], valign: "middle", autoPage: false, fontFace: BODY };
    if (rowH) opts.rowH = rowH;
    s.addTable([head, ...body], opts);
  };
  // Encadré gris, texte en serif bleu nuit.
  const callout = (s, x, y, w, h, text, size = 13) => {
    s.addShape(pres.ShapeType.roundRect, { x, y, w, h, rectRadius: 0.14, fill: { color: SOFT }, line: { color: SOFT, width: 0 } });
    T(s, text, { x: x + 0.22, y: y + 0.12, w: w - 0.44, h: h - 0.24, fontFace: BODY, bold: true, fontSize: size, color: NAVY, lineSpacingMultiple: 1.25, valign: "middle" });
  };
  // Case de grille : fond gris, intertitre, texte.
  const cell = (s, x, y, w, h, t, d, { size = 12 } = {}) => {
    s.addShape(pres.ShapeType.roundRect, { x, y, w, h, rectRadius: 0.14, fill: { color: SOFT }, line: { color: SOFT, width: 0 } });
    T(s, t, { x: x + 0.2, y: y + 0.14, w: w - 0.4, h: 0.3, fontFace: BODY, bold: true, fontSize: size, color: INK });
    T(s, d, { x: x + 0.2, y: y + 0.5, w: w - 0.4, h: h - 0.6, fontSize: size - 1, color: MUTED, lineSpacingMultiple: 1.3 });
  };
  // Capture de la démonstration, encadrée, avec légende.
  const shot = (s, path, x, y, w, caption, { capSize = 10 } = {}) => {
    const h = w / RATIO;
    s.addImage({ path, x, y, w, h });
    s.addShape(pres.ShapeType.rect, { x, y, w, h, fill: { type: "none" }, line: { color: LINE, width: 0.75 } });
    if (caption) T(s, caption, { x, y: y + h + 0.06, w, h: 0.42, fontSize: capSize, color: MUTED, lineSpacingMultiple: 1.2 });
    return h;
  };
  // Bouton vers la démonstration, adresse en dessous.
  const button = (s, x, y, w, { h = 0.46, key } = {}) => {
    s.addText("Try Aucteva", { shape: pres.ShapeType.roundRect, rectRadius: 0.04, x, y, w, h, fill: { color: PETROLE }, line: { color: PETROLE, width: 0 }, fontFace: BODY, bold: true, fontSize: 12, color: "FFFFFF", align: "center", valign: "middle", margin: 0, hyperlink: { url: HREF, tooltip: "Try Aucteva" } });
    s.addText([{ text: DEMO_URL, options: { hyperlink: { url: HREF }, color: NAVY, underline: { style: "sng" } } }], { x, y: y + h + 0.08, w, h: 0.25, isTextBox: true, margin: 0, fontFace: BODY, fontSize: 9, align: "center", valign: "top" });
    if (key) positions[key] = { x, y, w, h };
  };
  // Une issue : pastille, libellé en serif, description.
  const issue = (s, x, y, w, color, lab, desc, { size = 14, descSize = 11 } = {}) => {
    dot(s, x, y + 0.09, color, size > 12 ? 0.13 : 0.11);
    T(s, lab, { x: x + 0.28, y, w: w - 0.2, h: 0.35, fontFace: BODY, bold: true, fontSize: size, color: INK });
    T(s, desc, { x: x + 0.28, y: y + 0.36, w: w - 0.28, h: 0.7, fontSize: descSize, color: MUTED, lineSpacingMultiple: 1.25 });
  };
  const add = () => pres.addSlide({ masterName: "PAPER" });
  const ctx = { pres, T, H2, COL, LEAD, P, paras, table, callout, cell, shot, button, issue, dot, rule, foot, add };
  slides.forEach((fn, i) => fn(ctx, i + 1));
  return pres.writeFile({ fileName }).then(() => applyTheme(fileName, THEME)).then(() => console.log("ok", fileName));
}

// ───────────────────────── Contenus (anglais)
const SECTIONS = ["Idea", "Theme", "Innovation", "Technology", "Business plan", "Impact"];
const CAP = {
  fiche: "A tool page: each question answered in plain language, with the exact clause and what to do. ChatGPT, Europe Terms of Use.",
  texte: "\"See it in the text\" opens the original terms, the quoted sentence highlighted. Character.AI Terms of Service.",
  biblio: "The free library: tools already read, with the number of risky and unclear points found in each text.",
  pro: "Aucteva Pro, already prototyped for companies: the contract read against the intended use, then validated by a lawyer.",
};
const DECIDE = [
  ["Training", "do my conversations train the AI, and can I opt out"],
  ["Rights over content", "who can reuse what I write and what the AI produces"],
  ["Retention", "how long my data is kept, and whether I can delete it"],
  ["Liability", "who carries the risk when the AI is wrong"],
];
const THEME_ROWS = [
  ["Trust in AI systems", "every answer comes with a quote the user can check in the source: Aucteva never asks to be believed"],
  ["Over-reliance on digital tools", "Aucteva points to the passage and lets the person judge, instead of handing out a verdict to accept"],
  ["Critical evaluation of content", "it builds a reflex: before trusting a tool with your data, read what it says it will do with it"],
  ["Detecting digital risks", "hidden clauses become concrete risks and concrete actions, such as an opt-out setting"],
];
const COMPARE = [
  ["Reading the terms yourself", "15 to 60 min per tool", "legal English, clauses hard to spot"],
  ["Asking a general chatbot", "a few seconds", "no proof: it can misquote or invent a clause"],
  ["Community summaries (ToS;DR)", "instant, when they exist", "volunteer-based, general criteria not built for AI"],
  ["Aucteva", "about 45 seconds", "every quote checked word for word in the source"],
];
const STEPS = [
  ["Collect", "a link, a PDF, a Word file or pasted text; the library keeps one reading per version of the terms"],
  ["Read", "a large language model reads the full text and returns structured JSON: 12 review areas, each with a status and an exact quote"],
  ["Verify", "the server searches every quote in the source; a quote that cannot be found is discarded"],
  ["Decide", "fixed rules turn the clauses into statuses and, for companies, a risk level: the model never sets the score"],
  ["Explain", "plain-language answers in French or English, the clause highlighted in context, practical advice"],
];
const STACK = "Serverless back end on Cloudflare Workers with a durable registry, document ingestion from links, PDF and Word, and an MCP connector so other AI assistants can query Aucteva and show its quotes. Already online.";
const OFFERS = [
  ["Aucteva for everyone, free", "Students, families and associations read any AI tool's terms for free. The public library is the social mission and the growth channel."],
  ["Aucteva Pro, for companies", "A company decides which AI tools its staff may use: an opinion per tool and use case, lawyer validation, a register. Already prototyped."],
  ["Schools and associations", "A workshop kit, \"Read before you accept\", and a campus licence for universities."],
  ["Grants and foundations", "Digital literacy is a public priority: grants fund workshops and the free library."],
];
const ROADMAP = [
  ["Jan to Mar 2027", "library of the 50 most used AI tools, pilot with the partner association", "2 workshops at Paris 1, 500 readings"],
  ["Apr to Dec 2027", "alerts when terms change, 200 tools, workshop kit", "10,000 readings, 2 Pro pilots"],
  ["2028", "Pro subscriptions finance the free public service", "break-even on running costs"],
];
const COST = "Cost logic: a version of a tool's terms is read once, then served to every user. Costs grow with the number of tools, not of users, and hosting is serverless.";
const WHO = [
  ["Students", "who use AI tools for their studies and meet them again in recruitment: HireVue, Workable and Welcome to the Jungle are in our library"],
  ["Young people", "on companion chatbots such as Character.AI or Snapchat My AI"],
  ["Associations and small structures", "that adopt AI tools without a lawyer"],
  ["People less at ease with digital tools", "reached through our partner association and its workshops"],
];
const MEASURE = [
  ["Reach", "readings served, tools covered, workshop participants"],
  ["Behaviour change", "share of users who change a setting or a habit, asked in one question after each reading"],
  ["Critical reflex", "share of users who open \"See it in the text\" to check an answer"],
  ["Partners", "associations and schools that use Aucteva with their public"],
];
const CSR = "We will work with a French digital-inclusion association. If we win the CSR award, its 5,000 euros will fund free \"Read before you accept\" workshops with its public, and the team's share will keep the library free.";

// ───────────────────────── Slides
const s1 = ({ add, T, rule, shot, button, foot }) => {
  const s = add();
  T(s, "Sopra Steria International Student Challenge 2026-2027 | Subtheme 1: understanding and detecting digital risks", { x: M, y: 0.8, w: 11, h: 0.3, fontSize: 11, color: MUTED });
  T(s, BRAND, { x: M, y: 1.75, w: 6.2, h: 1.1, fontFace: BODY, bold: true, fontSize: 52, color: NAVY });
  rule(s, M, 2.95, 1.6, ACCENT, 5);
  T(s, "Every AI tool.\nWhat you really accept.", { x: M, y: 3.15, w: 6.2, h: 0.95, fontFace: BODY, bold: true, fontSize: 22, color: NAVY, lineSpacingMultiple: 1.05 });
  T(s, "Aucteva reads the full terms of use of AI tools and answers in plain language. Every answer points to the exact clause, so people check instead of trusting.", { x: M, y: 4.2, w: 5.7, h: 1.0, fontSize: 14, color: INK, lineSpacingMultiple: 1.3 });
  T(s, "Free for everyone. Aucteva Pro for companies.", { x: M, y: 5.25, w: 5.7, h: 0.35, fontSize: 13, color: MUTED });
  T(s, "Prepared by Céline Lin, Tom Petit Vallois and [3rd member], Université Paris 1 Panthéon-Sorbonne", { x: M, y: 6.15, w: 5.9, h: 0.5, fontSize: 11.5, color: INK, lineSpacingMultiple: 1.2 });
  const h = shot(s, "shots/pub-fiche.png", 7.1, 1.75, 5.23, CAP.fiche);
  button(s, 7.1 + 5.23 - 2.2, 1.75 + h + 0.62, 2.2, { key: "sopra1" });
  // Mascotte « Fine Print » (mascotte/build.mjs), sous la légende de la capture, à gauche du bouton
  s.addImage({ path: "shots/mascotte.png", x: 7.15, y: 1.75 + h + 0.6, w: 1.42 * 1241 / 1400, h: 1.42, altText: "Fine Print, the Aucteva mascot, reading terms of use with a magnifying glass" });
  foot(s, "", 0);
  s.addNotes("Idea: Aucteva shows what you really accept when you use an AI tool, every answer backed by the exact clause.");
};

const s2 = ({ add, H2, LEAD, COL, paras, table, foot }, n) => {
  const s = add();
  H2(s, "We trust AI tools with our data without reading the deal.", "Link to the theme", "Theme");
  const lw = 5.2, rx = M + lw + 0.5, rw = CW - lw - 0.5;
  LEAD(s, "Every AI tool asks for one click on \"I agree\". Behind it, up to 15,000 words decide what happens to everything we type.", M, TOP, lw, 0.95, { fontSize: 12.5 });
  COL(s, "What the terms decide, and nobody reads", M, 2.8, lw);
  paras(s, M, 3.22, lw, 2.05, DECIDE.map(([t, d]) => [t, d]), { size: 11.5, gap: 3 });
  paras(s, M, 5.3, lw, 1.15, [["Found in real terms", "Character.AI takes a perpetual, irrevocable licence on users' content, which survives the closing of the account. DeepSeek and Character.AI cap their liability at 100 dollars for free users."]], { size: 11.5, gap: 0 });
  COL(s, "How Aucteva answers subtheme 1", rx, TOP, rw);
  table(s, rx, TOP + 0.45, rw, [rw * 0.34, rw * 0.66], ["Topic of the subtheme", "What Aucteva does"], THEME_ROWS, { size: 10.5, rowH: [0.4, 0.8, 0.8, 0.8, 0.8] });
  foot(s, "Sources: Character.AI Terms of Service, DeepSeek Terms of Use, read by Aucteva, quotes verified word for word, November 2026.", n);
  s.addNotes("Link to the theme: the cognitive side of digital responsibility, trust in AI and critical evaluation, applied to the terms we never read.");
};

const s3 = ({ add, H2, COL, shot, table, callout, foot }, n) => {
  const s = add();
  H2(s, "An AI that proves what it says, quote by quote.", "Why it is innovative", "Innovation");
  const lw = 5.6, rx = M + lw + 0.45, rw = CW - lw - 0.45;
  const h = shot(s, "shots/pub-texte.png", M, TOP, lw, CAP.texte);
  callout(s, M, TOP + h + 0.55, lw, BOT - (TOP + h + 0.55), "Aucteva never asks to be believed. The model reads, the code checks every quote word for word and sets the result.", 12.5);
  COL(s, "How people understand terms today", rx, TOP, rw);
  table(s, rx, TOP + 0.45, rw, [rw * 0.36, rw * 0.26, rw * 0.38], ["Approach", "Time", "Limit"], COMPARE.map((r, i) => i === 3 ? r.map((c) => [{ text: c, options: { color: NAVY, fontFace: BODY, bold: true } }]) : r), { size: 10.5, rowH: [0.4, 0.7, 0.7, 0.7, 0.7] });
  foot(s, "Reading time: our estimate for terms of 4,000 to 15,000 words. ToS;DR: tosdr.org, volunteer-rated summaries of terms of service.", n);
  s.addNotes("Why innovative: proof built into the product. A quote that cannot be found in the text never reaches the user.");
};

const s4 = ({ add, H2, COL, table, P, paras, shot, foot }, n) => {
  const s = add();
  H2(s, "The model reads the text; the code checks every quote.", "Underlying technologies", "Technology");
  const lw = 6.3, rx = M + lw + 0.45, rw = CW - lw - 0.45;
  COL(s, "From terms of use to plain answers", M, TOP, lw);
  table(s, M, TOP + 0.45, lw, [lw * 0.2, lw * 0.8], ["Step", "What happens"], STEPS, { size: 10, rowH: [0.36, 0.55, 0.62, 0.55, 0.62, 0.55] });
  P(s, STACK, M, 5.55, lw, 0.9, { fontSize: 10 });
  const h = shot(s, "shots/pub-bibliotheque.png", rx, TOP, rw, CAP.biblio, { capSize: 9.5 });
  COL(s, "Tested on 37 real AI-tool contracts", rx, TOP + h + 0.62, rw);
  paras(s, rx, TOP + h + 1.05, rw, 1.0, [["315 of 315 quotes", "found word for word in the source"], ["45 seconds", "average reading time per contract"]], { size: 11, gap: 2 });
  foot(s, "Test runs of November 2026 on public terms, data processing agreements and policies of 37 AI tools, from OpenAI and Google to HireVue.", n);
  s.addNotes("Technology: model reading with structured output, server-side quote verification, fixed rules, serverless hosting.");
};

const s5 = ({ add, H2, COL, cell, table, P, foot }, n) => {
  const s = add();
  H2(s, "Free for people, paid for by companies.", "Business plan", "Business plan");
  const lw = 5.6, rx = M + lw + 0.45, rw = CW - lw - 0.45;
  COL(s, "Who uses it, who pays", M, TOP, lw);
  const g = 0.2, cw = (lw - g) / 2, ch = 1.95, y0 = TOP + 0.5;
  OFFERS.forEach(([t, d], i) => cell(s, M + (i % 2) * (cw + g), y0 + Math.floor(i / 2) * (ch + g), cw, ch, t, d, { size: 11 }));
  COL(s, "Roadmap and targets", rx, TOP, rw);
  table(s, rx, TOP + 0.45, rw, [rw * 0.22, rw * 0.46, rw * 0.32], ["Period", "Milestones", "Targets"], ROADMAP, { size: 10.5, rowH: [0.38, 0.72, 0.6, 0.6] });
  P(s, COST, rx, 4.75, rw, 0.85, { fontSize: 11 });
  P(s, "Targets are team hypotheses, to be refined with the Sopra Steria mentors.", rx, 5.8, rw, 0.4, { fontSize: 10, color: GREY });
  foot(s, "", n);
  s.addNotes("Business plan: the free service is the mission and the acquisition channel; Aucteva Pro, already prototyped, pays for it.");
};

const s6 = ({ add, H2, COL, paras, table, callout, foot }, n) => {
  const s = add();
  H2(s, "People stop clicking \"I agree\" blindly.", "Societal impact", "Impact");
  const lw = 5.4, rx = M + lw + 0.5, rw = CW - lw - 0.5;
  COL(s, "Who benefits", M, TOP, lw);
  paras(s, M, TOP + 0.45, lw, 3.2, WHO, { size: 12, gap: 6 });
  callout(s, M, 5.35, lw, 1.1, "Informed consent, concrete protection and a lasting reflex: check the source before you trust a tool.", 12.5);
  COL(s, "How we measure it", rx, TOP, rw);
  table(s, rx, TOP + 0.45, rw, [rw * 0.3, rw * 0.7], ["Indicator", "Measure"], MEASURE, { size: 10.5, rowH: [0.36, 0.42, 0.55, 0.55, 0.42] });
  COL(s, "Partner association and CSR award", rx, 4.7, rw);
  paras(s, rx, 5.15, rw, 1.3, [["", CSR]], { size: 11.5, gap: 0 });
  foot(s, "", n);
  s.addNotes("Societal impact: who benefits, how we measure it, and what the CSR award would fund.");
};

(async () => {
  await makeDeck("aucteva-sopra.pptx", [s1, s2, s3, s4, s5, s6], `${BRAND}, Sopra Steria International Student Challenge 2026-2027`, SECTIONS);
  fs.writeFileSync("link-positions-sopra.json", JSON.stringify(positions, null, 2));
})();
