# Provenance des assets visuels

Les douze illustrations planétaires originales ont été créées pour SimulationLabs avec l’outil intégré imagegen, une génération par monde. Aucun asset de jeu existant n’a été utilisé comme entrée. Les inspirations de genre portent sur l’éclairage, l’échelle et le traitement de la matière. Les illustrations sont intégrées pour l’usage du projet. Les captures documentent leur présentation dans le produit.

| Suffixe | Fonction | Format et contraintes |
| --- | --- | --- |
| `-thumb` | Carte et liste | WebP transparent, 208 × 208, plafond 17 000 octets |
| `-mobile` | Portrait mobile | WebP transparent, 384 × 384, plafond 62 000 octets |
| `-portrait` | Portrait ordinateur | WebP transparent, 720 × 720, plafond 145 000 octets |
| `-review` | Maître et revue rapprochée | WebP transparent, 1024 × 1024, hors des ressources servies |

Avec Chromium Playwright disponible, lancer `node tooling/visual/planets.mjs` depuis la racine pour créer les dérivés à partir des maîtres versionnés. Pour importer un nouveau jeu de sources PNG transparentes, lancer la même commande avec le dossier des douze sources nommées `world-01.png` à `world-12.png`. Le script recadre le contenu visible avec une marge commune et conserve l’alpha.

Les prompts exacts sont consignés dans [PROMPTS_VIS_001.md](PROMPTS_VIS_001.md).

## Fond galactique VIS-002

`apps/web/public/visual/galaxy/survey.webp` est une création originale issue d’ImageGen intégré pour SimulationLabs. Le visuel est partagé entre la carte, la vue orbitale et le voyage. Export WebP 1440 × 960 à qualité 0,79 via Canvas Chromium, 38 692 octets. La sonde, les tracés et les masques de lumière sont des éléments SVG et CSS d’origine, générés dans l’application.

Prompt source

> Original space survey photograph for a dark sci-fi scientific exploration game galaxy navigation map, wide cinematic 3:2 landscape. A dark open deep-sky composition, very dark midnight navy #060b16 especially middle left and right, desaturated indigo and soft teal volume and a diffuse violet emission nebula sweeping diagonally from lower left to upper right in broken dusty filaments. Smaller amber interstellar dust on the far left; exquisite but restrained detail like long-exposure telescope photography, large areas of dark negative space across the whole sky for UI planets and labels; dim distant stars and several subtly bright stellar clusters. Dark, quiet, evocative, no planets, no lens streaks, no prominent bright cores, no text, no charts or grid, no frames. Edge-to-edge art. No references to proprietary assets.

## Boss, audio et quêtes VIS-003 et VIS-004

Les illustrations des boss et les formes orbitales des quêtes sont des compositions SVG originales codées pour SimulationLabs. Les sons et l’ambiance sont des synthèses Web Audio originales définies dans l’application. Les ressources et leurs captures sont intégrées pour l’usage du projet. Aucune ressource externe sous licence n’entre dans ces trois ensembles. Voir [la direction des boss](BOSS_DIRECTION.md), [la direction sonore](AUDIO_DIRECTION.md) et [la recette des quêtes](../recette/vis-004/README.md).
