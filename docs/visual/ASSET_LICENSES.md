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
