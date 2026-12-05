# Provenance des assets visuels

Les 36 WebP sous `apps/web/public/visual/planets/` sont des illustrations procédurales originales de SimulationLabs. Elles sont mises à disposition pour l’usage du projet. Aucune image, texture ni police tierce ne participe à leur génération. Les captures de recette documentent l’interface et les illustrations du projet.

| Suffixe | Fonction | Format et contraintes |
| --- | --- | --- |
| `-thumb` | Carte et liste | WebP transparent, 144 × 144 |
| `-portrait` | Fiche et repli | WebP transparent, 360 × 360 |
| `-atlas` | Rotation de la fiche | WebP transparent, 1536 × 1728 en 72 cellules, chargement à la demande |

Avec l’outillage pnpm du dépôt et Chromium Playwright disponible, lancer `node tooling/visual/planets.mjs` depuis la racine. Le script encode avec le navigateur et réécrit ces trois variantes pour chacun des douze IDs. Les graines, matériaux, palettes et géométries sont versionnés dans ce script. Les choix artistiques sont détaillés dans [l’atlas](PLANET_ART_BIBLE.md).
