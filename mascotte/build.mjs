// Génère les livrables 2D à partir de src/mascot-markup.js (source unique du dessin).
//   node build.mjs          → mascot.svg, mascot-favicon.svg, Mascot.tsx
//   node build.mjs --png    → en plus, les PNG 512 / 1024 / 2048 (fond transparent et fond off-white)
// Les PNG passent par Chrome en mode headless, qui rend les filtres SVG (feutrine) fidèlement.
import { writeFileSync, mkdirSync, rmSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { markup, faviconMarkup, FAVICON_VIEWBOX, BODY } from "./src/mascot-markup.js";

const here = dirname(fileURLToPath(import.meta.url));
const out = (f) => join(here, f);
// Cadrage : le dessin est recentré dans un carré de 512 avec de l'air tout autour.
const VIEWBOX = "29 4 512 512";
const TITLE = "Fine Print, la mascotte qui lit les petites lignes";

// Feuille d'animation partagée par Mascot.tsx et demo/public/mascot.js. ROOT est remplacé par l'id de l'instance.
const CSS_SRC = `
#ROOT .fp-sway, #ROOT .fp-blink, #ROOT .fp-read { transform-box: view-box; }
#ROOT .fp-sway  { transform-origin: 226px 350px; }
#ROOT .fp-blink { transform-origin: 252px 183px; }
#ROOT .fp-read  { transform-origin: 152px 262px; }
#ROOT.is-animated .fp-sway  { animation: fp-sway 3.6s ease-in-out var(--fp-t, 0s) infinite alternate; }
#ROOT.is-animated .fp-blink { animation: fp-blink 4.2s linear var(--fp-t, 0s) infinite; }
#ROOT.is-animated .fp-read  { animation: fp-read 2.8s ease-in-out var(--fp-t, 0s) infinite alternate; }
@keyframes fp-sway  { from { transform: rotate(-1.6deg); } to { transform: rotate(1.6deg); } }
@keyframes fp-blink { 0%, 93%, 100% { transform: scaleY(1); } 95.5% { transform: scaleY(0.08); } }
@keyframes fp-read  { from { transform: rotate(-3deg); } to { transform: rotate(3.5deg); } }
@media (prefers-reduced-motion: reduce) { #ROOT .fp-sway, #ROOT .fp-blink, #ROOT .fp-read { animation: none !important; } }
`;
const CSS_TPL = CSS_SRC.replaceAll("ROOT", "${root}");

// 1. SVG statique
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${VIEWBOX}" width="512" height="512" role="img" aria-label="${TITLE}">
<title>${TITLE}</title>${markup("fp")}</svg>
`;
writeFileSync(out("mascot.svg"), svg);

// 2. Favicon simplifié (lisible à 32 px)
writeFileSync(out("mascot-favicon.svg"), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${FAVICON_VIEWBOX}" width="32" height="32">${faviconMarkup()}</svg>
`);

// 3. Composant React : le dessin est injecté tel quel, avec un préfixe d'identifiants propre à chaque instance.
const tsx = `// Mascot.tsx : mascotte « Fine Print » animée.
// FICHIER GÉNÉRÉ par build.mjs à partir de src/mascot-markup.js : modifier le dessin là-bas, puis relancer \`node build.mjs\`.
//
// Usage : <Mascot size={200} animated />
//   size      largeur et hauteur en px (défaut 256)
//   animated  active le clignement des yeux (toutes les ~4 s), le balancement du corps et la loupe qui « lit »
//   variant   "full" (défaut) ou "icon" : version simplifiée pour les très petites tailles (favicon, avatar)
// Les animations sont en CSS pur et se coupent si l'utilisateur a demandé moins de mouvement (prefers-reduced-motion).
import { useId } from "react";

export type MascotProps = {
  size?: number;
  animated?: boolean;
  variant?: "full" | "icon";
  title?: string;
  className?: string;
};

// Silhouette du corps, partagée par la version complète et la version icône
const BODY = ${JSON.stringify(BODY)};

// prettier-ignore
const markup: (p: string) => string = ${markup.toString()};

// prettier-ignore
const faviconMarkup: () => string = ${faviconMarkup.toString()};

// Animations. Chaque groupe animé tourne autour d'un point fixe exprimé dans le repère du viewBox.
// --fp-t décale les animations dans le temps (le site s'en sert pour garder le mouvement continu quand il redessine).
const css = (root: string) => \`${CSS_TPL}\`;

export default function Mascot({ size = 256, animated = true, variant = "full", title = "${TITLE}", className }: MascotProps) {
  // useId garantit des identifiants uniques (dégradés, filtres) quand plusieurs mascottes partagent une page.
  const root = "fp" + useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const icon = variant === "icon";
  const html = icon ? faviconMarkup() : \`<style>\${css(root)}</style>\${markup(root)}\`;
  return (
    <svg
      id={root}
      className={[animated && !icon ? "is-animated" : "", className].filter(Boolean).join(" ")}
      xmlns="http://www.w3.org/2000/svg"
      viewBox={icon ? "${FAVICON_VIEWBOX}" : "${VIEWBOX}"}
      width={size}
      height={size}
      role="img"
      aria-label={title}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
`;
writeFileSync(out("Mascot.tsx"), tsx);
console.log("écrit : mascot.svg, mascot-favicon.svg, Mascot.tsx");

// 4. Module pour le site Aucteva (ES modules sans build) + SVG statique pour les pages HTML simples
const SITE = join(here, "..", "demo", "public");
const siteJs = `// mascot.js : mascotte « Fine Print » pour le site.
// FICHIER GÉNÉRÉ par mascotte/build.mjs à partir de mascotte/src/mascot-markup.js : ne pas modifier à la main.
//
// mascotSVG({ size, animated, variant, label }) renvoie le SVG en texte, à insérer dans un gabarit.
// Sans label, la mascotte est décorative (aria-hidden). Le décalage --fp-t garde le mouvement continu
// quand une vue est redessinée toutes les quelques secondes (attente du chat, par exemple).
const BODY = ${JSON.stringify(BODY)};
// prettier-ignore
const markup = ${markup.toString()};
// prettier-ignore
const faviconMarkup = ${faviconMarkup.toString()};
const css = (root) => \`${CSS_TPL}\`;
const CYCLE_MS = 100800; // plus petit multiple commun des 3 cycles d'animation (7,2 s, 4,2 s et 5,6 s)
let seq = 0;

export function mascotSVG({ size = 200, animated = true, variant = "full", label = "" } = {}) {
  const root = "fpm" + ++seq;
  const icon = variant === "icon";
  const a11y = label ? \`role="img" aria-label="\${label.replace(/"/g, "&quot;")}"\` : 'aria-hidden="true" focusable="false"';
  const body = icon ? faviconMarkup() : \`<style>\${css(root)}</style>\${markup(root)}\`;
  return \`<svg id="\${root}" class="fp-mascot\${animated && !icon ? " is-animated" : ""}" xmlns="http://www.w3.org/2000/svg" viewBox="\${icon ? "${FAVICON_VIEWBOX}" : "${VIEWBOX}"}" width="\${size}" height="\${size}" style="--fp-t:\${-(Date.now() % CYCLE_MS)}ms" \${a11y}>\${body}</svg>\`;
}
`;
if (existsSync(SITE)) {
  writeFileSync(join(SITE, "mascot.js"), siteJs);
  writeFileSync(join(SITE, "img", "mascotte.svg"), svg);
  console.log("écrit : demo/public/mascot.js, demo/public/img/mascotte.svg");
}

// 5. PNG
if (process.argv.includes("--png")) {
  const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
  const tmp = out(".render");
  mkdirSync(tmp, { recursive: true });
  mkdirSync(out("png"), { recursive: true });
  for (const size of [512, 1024, 2048]) {
    for (const [bg, label] of [["transparent", "transparent"], ["#F5F1E8", "offwhite"]]) {
      const page = join(tmp, `p-${size}-${label}.html`);
      writeFileSync(page, `<!doctype html><meta charset="utf-8"><style>html,body{margin:0;background:${bg}}svg{display:block}</style>${svg.replace('width="512" height="512"', `width="${size}" height="${size}"`)}`);
      const file = out(`png/mascot-${size}-${label}.png`);
      execFileSync(CHROME, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1",
        `--window-size=${size},${size}`, "--default-background-color=00000000", `--screenshot=${file}`, "file://" + page], { stdio: "ignore" });
      console.log("écrit :", `png/mascot-${size}-${label}.png`);
    }
  }
  rmSync(tmp, { recursive: true, force: true });
}
