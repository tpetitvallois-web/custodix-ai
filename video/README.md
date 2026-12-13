# Vidéo de démonstration d'Aucteva

Vidéo muette et sous-titrée de 53 secondes, filmée sur le vrai site https://aucteva.pages.dev, puis intégrée à l'accueil
(section `#video` de `renderPublic` dans `~/custodix-ai/demo/public/public.js`, fichiers dans `demo/public/video/`).

## Refaire la vidéo

1. Captation (Chrome headless, images du screencast CDP horodatées, curseur dessiné dans la page) :
   - `node capchat.mjs chat1 "Character.AI garde-t-il mes conversations ?"` (déclenche une vraie lecture)
   - `node capfiche.mjs` (fiche ChatGPT, aucune lecture)
   - `node capchat.mjs chat2 "Granola utilise-t-il mes notes de réunion pour entraîner son IA ?"` (vraie lecture avec recherche en ligne)
   - `node caphome.mjs home1 "<question>"` et `home2` : l'accueil et la frappe avec le front local (JS et CSS de
     `demo/public` servis à la place de ceux du site en ligne), sans rien envoyer.
   - `node capreplay.mjs chat1b CV-2026-0024` et `chat2b CV-2026-0025` : les deux vraies conversations rejouées dans le
     front local, avec les durées réelles d'attente et de recherche, sans nouvelle lecture. C'est la version utilisée.
   Les images vont dans `raw/<nom>/` avec `frames.json` (horodatage de chaque image et repères `mark`).
   Si la machine est chargée (rendu vidéo d'une autre session), la cadence tombe sous 15 images/s : attendre et refaire.
2. Calques (légendes, badge, carte de fin) : textes dans `overlays.json`, rendu par `node overlays.mjs` en Montserrat.
3. Montage : `.venv/bin/python build.py` produit `out/master.mp4`. La table de montage est dans `build.py`
   (segments source avec vitesse, zooms, légendes) ; si une captation est refaite, recaler les temps avec
   `.venv/bin/python sheet.py <nom> <t1> <t2> ...` qui produit une planche dans `probe/`.
4. Exports : `./export.sh` produit `out/aucteva-demo.mp4`, `.webm` et `.jpg` (affiche prise à 19 s, `POSTER=…` pour changer),
   à copier dans `~/custodix-ai/demo/public/video/`. Chaque fichier doit rester sous 15 Mo.

Musique : piste « light corporate ambient positive » du catalogue de musiques de HeyGen (id 4ac59c6b, 94 s), dans
`music/`, recherchée avec `heygen audio sounds list` sur le compte de Tom. `export.sh` la coupe à la durée de la vidéo, ajoute
un fondu d'entrée et de sortie et la ramène à -18 LUFS (`MUSIC=…` pour en changer). Vérifier les conditions d'utilisation
de HeyGen avant un usage public hors du site.

Dépendances : Playwright vient de `~/gererseul-guide/node_modules` (lien), Pillow et NumPy dans `.venv`.

## Version anglaise pour le deck Sopra (décembre 2026)

Copie des scripts de `~/aucteva-video` (les images captées et les rendus restent hors du dépôt).
1. `node cap-en.mjs en1 "Are my ChatGPT conversations used to train AI models?"` : une seule prise sur le site en ligne,
   interface en anglais (accueil, vraie lecture, réponse, fiche ChatGPT, « See it in the text », retour au chat).
2. `node overlays.mjs overlays-en.json` puis `.venv/bin/python build_en.py` : montage de 38 s dans `out/master-en.mp4`.
3. Musique avec `compose.py`, puis encodage H.264 + AAC (`out/aucteva-demo-en.mp4`), copié dans
   `sopra/template/media/` où `build_redesign.py` l'intègre à la slide 2 avec sa vignette.

## Démo anglaise aux couleurs de la palette (décembre 2026)

1. `node cap-en.mjs en3 "Are my ChatGPT conversations used to train AI models?"` (ajouter `LOCAL_FRONT=1` pour filmer le
   style de `demo/public` avant sa mise en ligne).
2. `node overlays-palette.mjs overlays-en-palette.json` : légendes en encre, carte de fin en ivoire avec l'accent `#DAF9FF`
   et le logo `ov/logo-palette.svg` (encre et `#7DBFD0`).
3. `.venv/bin/python build_en_accent.py out/master-en-accent.mp4 en3` : les temps écrits pour la prise en1 sont recalés
   sur les repères de la nouvelle prise, et le montage garde ses 38 s.
4. Musique et encodage comme plus haut, puis copie dans `sopra/template/media/aucteva-demo-en-palette.mp4` (et l'affiche
   en `.png`), que `mix_charte.py` met dans la slide 8.
