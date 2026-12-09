# SHOW-006 — Recette de la landing

Aperçu du build statique à `http://127.0.0.1:4188/`. Pour le relancer, exécuter `pnpm --filter @simulation-academy/showcase build` puis `pnpm --filter @simulation-academy/showcase preview`.

| Langue | Hero à 1440 px | Hero à 390 px | Auteur à 1440 px | Auteur à 390 px |
| --- | --- | --- | --- | --- |
| FR | [Capture](hero-fr-1440.png) | [Capture](hero-fr-390.png) | [Capture](auteur-fr-1440.png) | [Capture](auteur-fr-390.png) |
| EN | [Capture](hero-en-1440.png) | [Capture](hero-en-390.png) | [Capture](auteur-en-1440.png) | [Capture](auteur-en-390.png) |

Dans les deux langues, ouvrir la démo via le hero puis vérifier sa présence dans la navigation. Vérifier le lien vers le dépôt depuis le hero, le lien vers le profil GitHub dans la carte Auteur, le lien d’évitement et les perspectives de l’étude de cas. Le texte présente les 69 expériences comme le cursus prévu et décrit la publication progressive des cours. La carte Auteur présente six contributions et renvoie vers le profil GitHub public demandé.

Chromium a couvert les deux langues à 1440 × 900, 390 × 844 et 320 × 700. Les deux liens du hero sont visibles dès l’ouverture dans ces vues. L’accès à la démo au clavier, le mouvement réduit, le contenu de la section Auteur, l’absence de débordement et l’absence de requête privée ont été vérifiés. À 320 px, un ajustement de l’espace au-dessus du hero maintient le lien source dans la fenêtre.
