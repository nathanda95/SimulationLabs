# Provenance des assets visuels

Les 36 WebP sous `apps/web/public/visual/planets/` sont des illustrations procédurales originales de SimulationLabs. Elles sont mises à disposition pour l’usage du projet. Aucune image, texture ni police tierce ne participe à leur génération. Les captures de recette documentent l’interface et les illustrations du projet.

| Suffixe | Fonction | Format et contraintes |
| --- | --- | --- |
| `-thumb` | Carte et liste | WebP transparent, 208 × 208 |
| `-portrait` | Fiche et repli | WebP transparent, 640 × 640 |
| `-atlas` | Rotation de la fiche | WebP transparent, 1920 × 1440 en 48 cellules, chargement à la demande |

Avec l’outillage pnpm du dépôt et Chromium Playwright disponible, lancer `node tooling/visual/planets.mjs` depuis la racine. Le script encode avec le navigateur et réécrit ces trois variantes pour chacun des douze IDs. Les graines, palettes et géométries sont versionnées dans ce script. Le calcul de la matière se trouve dans `tooling/visual/planet-renderer.mjs`. La commande produit aussi les douze portraits de recette 1200 × 1200 sur fond stellaire commun, hors du dossier servi. Ajouter les IDs à la commande pour régénérer uniquement certains mondes. Les choix artistiques sont détaillés dans [l’atlas](PLANET_ART_BIBLE.md).
