// Mascot.tsx : mascotte « Fine Print » animée.
// FICHIER GÉNÉRÉ par build.mjs à partir de src/mascot-markup.js : modifier le dessin là-bas, puis relancer `node build.mjs`.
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
const BODY = "M222 64 C282 64 316 110 319 175 C322 235 324 290 300 312 C280 331 165 332 145 314 C120 292 118 235 121 175 C124 110 162 64 222 64 Z";

// prettier-ignore
const markup: (p: string) => string = (p) => `
<defs>
  <!-- Feutrine : lumière douce en haut à gauche -->
  <radialGradient id="${p}-felt" cx="34%" cy="24%" r="85%">
    <stop offset="0" stop-color="#16698A"/>
    <stop offset="0.5" stop-color="#00425C"/>
    <stop offset="1" stop-color="#00324A"/>
  </radialGradient>
  <radialGradient id="${p}-limb" cx="35%" cy="25%" r="85%">
    <stop offset="0" stop-color="#0E5F7F"/>
    <stop offset="1" stop-color="#00334A"/>
  </radialGradient>
  <linearGradient id="${p}-gold" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#F0CC5C"/>
    <stop offset="0.45" stop-color="#D4AF37"/>
    <stop offset="1" stop-color="#B8921F"/>
  </linearGradient>
  <!-- Manche laqué : reflet clair sur le dessus, plus sombre dessous -->
  <linearGradient id="${p}-handle" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#FFE27A"/>
    <stop offset="0.5" stop-color="#FFC629"/>
    <stop offset="1" stop-color="#D9A400"/>
  </linearGradient>
  <radialGradient id="${p}-glass" cx="38%" cy="32%" r="75%">
    <stop offset="0" stop-color="#D9E5EA" stop-opacity="0.92"/>
    <stop offset="1" stop-color="#8E9FA8" stop-opacity="0.88"/>
  </radialGradient>
  <radialGradient id="${p}-eye" cx="42%" cy="35%" r="70%">
    <stop offset="0" stop-color="#FFFFFF"/>
    <stop offset="1" stop-color="#E2E8EB"/>
  </radialGradient>
  <linearGradient id="${p}-curl" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#FFFDF8"/>
    <stop offset="0.55" stop-color="#EFE8DA"/>
    <stop offset="1" stop-color="#CFC4AE"/>
  </linearGradient>

  <!-- Aspect feutrine : bord très légèrement duveteux et fibres fines en surface -->
  <filter id="${p}-fx" x="-8%" y="-8%" width="116%" height="116%">
    <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="7" result="n"/>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="2.2" xChannelSelector="R" yChannelSelector="G" result="d"/>
    <feTurbulence type="fractalNoise" baseFrequency="1.9" numOctaves="1" seed="3" result="g"/>
    <feColorMatrix in="g" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0.26 0 0 0 -0.135" result="ga"/>
    <feComposite in="ga" in2="d" operator="in" result="gin"/>
    <feMerge><feMergeNode in="d"/><feMergeNode in="gin"/></feMerge>
  </filter>
  <filter id="${p}-soft" x="-40%" y="-120%" width="180%" height="340%">
    <feGaussianBlur stdDeviation="6"/>
  </filter>
</defs>

<!-- ombre douce sous les pieds -->
<ellipse cx="226" cy="352" rx="96" ry="12" fill="#00263A" opacity="0.22" filter="url(#${p}-soft)"/>

<!-- PARCHEMIN : une page « à plat » (300 x 100) projetée au sol par une matrice affine, en biais devant le personnage -->
<g id="scroll">
  <path d="M164 368 L404 352 L462 446 L222 462 Z" fill="#3A2E1A" opacity="0.12" filter="url(#${p}-soft)"/>
  <g transform="matrix(0.8 -0.055 0.55 0.92 157 359)">
    <rect x="0" y="0" width="300" height="100" fill="#FBF8F1" stroke="#E4DCCB" stroke-width="0.7"/>
    <!-- bord gauche légèrement relevé -->
    <path d="M0 0 C-4 6 -4 14 0 20" fill="none" stroke="#DDD3BF" stroke-width="1.4"/>
    <g fill="#3A3A3A" font-family="Georgia, 'Times New Roman', serif">
      <text x="62" y="14" font-size="12.5">Terms and Conditions</text>
      <text x="14" y="32" font-size="7.4" font-weight="700">1. Use of Service</text>
      <text x="14" y="55" font-size="7.4" font-weight="700">2. Data and Privacy</text>
      <text x="14" y="78" font-size="7.4" font-weight="700">3. Limitations</text>
    </g>
    <g fill="#3A3A3A" opacity="0.34">
      <rect x="88" y="27.6" width="196" height="2" rx="1"/><rect x="14" y="36" width="270" height="2" rx="1"/><rect x="14" y="41" width="248" height="2" rx="1"/><rect x="14" y="46" width="262" height="2" rx="1"/>
      <rect x="100" y="50.6" width="184" height="2" rx="1"/><rect x="14" y="59" width="266" height="2" rx="1"/><rect x="14" y="64" width="240" height="2" rx="1"/><rect x="14" y="69" width="258" height="2" rx="1"/>
      <rect x="74" y="73.6" width="210" height="2" rx="1"/><rect x="14" y="82" width="262" height="2" rx="1"/><rect x="14" y="87" width="232" height="2" rx="1"/>
    </g>
    <!-- extrémité qui s'enroule vers nous -->
    <rect x="0" y="91" width="300" height="15" rx="7.5" fill="url(#${p}-curl)" stroke="#D6CBB4" stroke-width="0.6"/>
    <g fill="#3A3A3A" opacity="0.22"><rect x="20" y="95" width="230" height="1.6" rx="0.8"/><rect x="20" y="99" width="200" height="1.6" rx="0.8"/></g>
    <ellipse cx="300" cy="98.5" rx="5" ry="7.5" fill="#F3EDE1" stroke="#CFC3AA" stroke-width="0.6"/>
    <path d="M300 98.5 m-0.8 0 a0.8 1.4 0 1 1 1.6 0 a2 3.4 0 1 1 -3.4 0.5 a3.2 5.4 0 1 1 5.6 -0.8" fill="none" stroke="#C4B696" stroke-width="0.5"/>
  </g>
</g>

<!-- PERSONNAGE : fp-sway le balance doucement autour des pieds -->
<g id="character" class="fp-sway">
  <g filter="url(#${p}-fx)">
    <g id="legs" fill="url(#${p}-limb)">
      <ellipse cx="181" cy="330" rx="27" ry="21"/>
      <ellipse cx="270" cy="326" rx="27" ry="20"/>
    </g>
    <path id="body" fill="url(#${p}-felt)" d="${BODY}"/>
  </g>

  <g id="eyes" class="fp-blink">
    <circle cx="221" cy="183" r="19.5" fill="url(#${p}-eye)"/>
    <circle cx="284" cy="183" r="19.5" fill="url(#${p}-eye)"/>
    <!-- pupilles tournées vers le bas et la droite, vers le parchemin -->
    <circle cx="226.5" cy="189" r="12" fill="#0E1216"/>
    <circle cx="289.5" cy="189" r="12" fill="#0E1216"/>
    <circle cx="223" cy="184.5" r="3.6" fill="#FFFFFF"/><circle cx="286" cy="184.5" r="3.6" fill="#FFFFFF"/>
    <circle cx="230.5" cy="193.5" r="1.4" fill="#FFFFFF" opacity="0.75"/><circle cx="293.5" cy="193.5" r="1.4" fill="#FFFFFF" opacity="0.75"/>
  </g>

  <g id="glasses" fill="none" stroke="url(#${p}-gold)" stroke-linecap="round">
    <path d="M183 167 L158 150" stroke-width="3.2"/>
    <circle cx="184" cy="167.5" r="2.8" fill="#D4AF37" stroke="none"/>
    <path d="M322 168 L330 160" stroke-width="3.2"/>
    <circle cx="322" cy="168.5" r="2.8" fill="#D4AF37" stroke="none"/>
    <circle cx="212" cy="181" r="30" fill="#FFFFFF" fill-opacity="0.08" stroke-width="4"/>
    <circle cx="293" cy="181" r="30" fill="#FFFFFF" fill-opacity="0.08" stroke-width="4"/>
    <path d="M242 180 Q252.5 171 263 180" stroke-width="3.4"/>
    <path d="M192 164 A22 22 0 0 1 210 157" stroke="#FFFFFF" stroke-opacity="0.6" stroke-width="2.2"/>
    <path d="M273 164 A22 22 0 0 1 291 157" stroke="#FFFFFF" stroke-opacity="0.6" stroke-width="2.2"/>
  </g>

  <!-- LOUPE tenue devant le ventre : fp-read la fait osciller autour de la main (152, 262) -->
  <g id="magnifier" class="fp-read">
    <g transform="translate(112 209) rotate(27.8)">
      <rect x="-4" y="-12.5" width="104" height="25" rx="12.5" fill="url(#${p}-handle)"/>
      <rect x="96" y="-9" width="16" height="18" rx="2.5" fill="url(#${p}-gold)"/>
      <rect x="111" y="-4.5" width="7" height="9" rx="1.5" fill="url(#${p}-gold)"/>
    </g>
    <circle cx="262" cy="242" r="40" fill="url(#${p}-glass)"/>
    <circle cx="262" cy="242" r="42" fill="none" stroke="url(#${p}-gold)" stroke-width="8"/>
    <circle cx="262" cy="242" r="37.6" fill="none" stroke="#8C6C10" stroke-opacity="0.35" stroke-width="1"/>
    <path d="M233 232 A30 30 0 0 1 252 213" fill="none" stroke="#FFFFFF" stroke-opacity="0.8" stroke-width="3.2" stroke-linecap="round"/>
  </g>
  <!-- bras gauche du personnage (à gauche de l'image) qui serre le manche, dessiné par-dessus -->
  <g id="arms">
    <path fill="url(#${p}-limb)" filter="url(#${p}-fx)" d="M122 212 C109 230 112 258 128 269 C144 280 172 271 179 254 C184 240 174 227 160 226 C148 225 139 219 136 210 Z"/>
    <!-- bras droit du personnage (à droite de l'image), le long du corps -->
    <path fill="url(#${p}-limb)" filter="url(#${p}-fx)" d="M311 226 C326 230 338 256 338 280 C338 294 326 298 320 288 C314 276 306 252 304 238 Z"/>
  </g>
</g>
`;

// prettier-ignore
const faviconMarkup: () => string = () => `
<path fill="#00425C" d="${BODY}"/>
<g fill="#FFFFFF" stroke="#D4AF37" stroke-width="12">
  <circle cx="208" cy="180" r="33"/>
  <circle cx="297" cy="180" r="33"/>
</g>
<circle cx="216" cy="190" r="15" fill="#0E1216"/><circle cx="305" cy="190" r="15" fill="#0E1216"/>
<path d="M108 207 L200 255" stroke="#FFC629" stroke-width="30" stroke-linecap="round"/>
<circle cx="262" cy="250" r="44" fill="#C9D6DB" stroke="#D4AF37" stroke-width="15"/>
`;

// Animations. Chaque groupe animé tourne autour d'un point fixe exprimé dans le repère du viewBox.
// --fp-t décale les animations dans le temps (le site s'en sert pour garder le mouvement continu quand il redessine).
const css = (root: string) => `
#${root} .fp-sway, #${root} .fp-blink, #${root} .fp-read { transform-box: view-box; }
#${root} .fp-sway  { transform-origin: 226px 350px; }
#${root} .fp-blink { transform-origin: 252px 183px; }
#${root} .fp-read  { transform-origin: 152px 262px; }
#${root}.is-animated .fp-sway  { animation: fp-sway 3.6s ease-in-out var(--fp-t, 0s) infinite alternate; }
#${root}.is-animated .fp-blink { animation: fp-blink 4.2s linear var(--fp-t, 0s) infinite; }
#${root}.is-animated .fp-read  { animation: fp-read 2.8s ease-in-out var(--fp-t, 0s) infinite alternate; }
@keyframes fp-sway  { from { transform: rotate(-1.6deg); } to { transform: rotate(1.6deg); } }
@keyframes fp-blink { 0%, 93%, 100% { transform: scaleY(1); } 95.5% { transform: scaleY(0.08); } }
@keyframes fp-read  { from { transform: rotate(-3deg); } to { transform: rotate(3.5deg); } }
@media (prefers-reduced-motion: reduce) { #${root} .fp-sway, #${root} .fp-blink, #${root} .fp-read { animation: none !important; } }
`;

export default function Mascot({ size = 256, animated = true, variant = "full", title = "Fine Print, la mascotte qui lit les petites lignes", className }: MascotProps) {
  // useId garantit des identifiants uniques (dégradés, filtres) quand plusieurs mascottes partagent une page.
  const root = "fp" + useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const icon = variant === "icon";
  const html = icon ? faviconMarkup() : `<style>${css(root)}</style>${markup(root)}`;
  return (
    <svg
      id={root}
      className={[animated && !icon ? "is-animated" : "", className].filter(Boolean).join(" ")}
      xmlns="http://www.w3.org/2000/svg"
      viewBox={icon ? "78 52 290 290" : "29 4 512 512"}
      width={size}
      height={size}
      role="img"
      aria-label={title}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
