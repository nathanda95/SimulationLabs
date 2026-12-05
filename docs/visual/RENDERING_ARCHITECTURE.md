# Architecture du rendu planétaire

- `CampaignGraph` conserve le positionnement et les liens natifs. `WorldDetail` conserve les prérequis, le graphe d’activités, la sélection et les actions. `Planet` reçoit un identifiant et un état de présentation.
- Les douze associations utilisent une liste d’IDs fermée. Les fixtures et futurs IDs inconnus, ainsi qu’une image indisponible, utilisent un globe statique CSS. Aucun catalogue éditorial ni texte pédagogique n’est embarqué dans les ressources graphiques.
- Chaque illustration originale possède un maître transparent de 1024 px. Le script de préparation cadre les sources PNG en préservant leur transparence et produit trois formats WebP. La carte et la liste utilisent 208 px. Le détail utilise 720 px sur ordinateur et une source 384 px adaptée au mobile.
- Une transformation CSS lente du portrait anime la fiche sur ordinateur. Le navigateur conserve la composition illustrée à chaque instant. La visibilité du document et un observateur d’intersection suspendent cette animation. La media query respecte le mouvement réduit et laisse le portrait fixe sur petit écran.
- Le détail ne télécharge aucun atlas. Le repli fonctionne lorsque l’observateur est absent ou lorsque le chargement du portrait échoue. Les commandes et textes restent en HTML.
- Les images sont servies par Vite depuis la même origine. Le rendu ne reçoit aucune API de mutation et ne dépend d’aucun service d’images en production.

Voir [ADR-0009](../adr/0009-rendu-planetaire.md), [origine et formats](ASSET_LICENSES.md) et [mesures](PERFORMANCE.md).
