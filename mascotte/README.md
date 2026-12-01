# Fine Print, la mascotte d'Aucteva

Une petite créature en feutrine bleu pétrole qui lit les CGU des outils d'IA à la loupe.

## Fichiers
- `src/mascot-markup.js` : **source unique du dessin 2D**. On ne modifie le dessin qu'ici.
- `build.mjs` : régénère `mascot.svg`, `mascot-favicon.svg` et `Mascot.tsx` (`node build.mjs`), et en plus les PNG (`node build.mjs --png`, via Chrome headless).
- `mascot.svg` : version vectorielle, groupes nommés `scroll`, `character`, `body`, `legs`, `arms`, `eyes`, `glasses`, `magnifier`.
- `mascot-favicon.svg` : version simplifiée lisible à 16 et 32 px (corps, lunettes, loupe).
- `Mascot.tsx` : composant React (`size`, `animated`, `variant="icon"`), animations CSS : clignement toutes les 4,2 s, balancement, loupe qui lit. Coupées si `prefers-reduced-motion`.
- `mascot-3d/` : scène Three.js r160 (primitives arrondies, feutrine avec sheen et normal map de fibres, ombres douces, rotation à la souris).
- `png/` : exports 512, 1024 et 2048 px, fond transparent et fond off-white `#F5F1E8`.
- `index.html` : aperçu des 3 versions côte à côte (à servir en HTTP, par exemple `python3 -m http.server 4327`).
