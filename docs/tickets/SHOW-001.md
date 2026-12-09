# SHOW-001 — Landing page publique

Priorité P1 · taille L · statut initial `pending`.

## Objectif et dépendances

Présenter SimulationLabs à un recruteur en quelques secondes, avec une direction cinématographique fidèle à Singularity et Beyond the Stars. Dépend de VIS-001 à VIS-004 acceptés. Lire la [vision Showcase](../showcase/SHOWCASE_VISION.md) et la [direction artistique](../visual/VISUAL_DIRECTION.md).

## Spécifications et contraintes

- Créer le socle statique autonome `apps/showcase` dans le monorepo. Réutiliser les composants graphiques et portraits VIS approuvés pour publication. Garder les données et le routage indépendants de l’Académie.
- Composer un hero planétaire, une présentation du concept, des fonctionnalités, du musée, du moteur pédagogique et des simulations WebAssembly. Présenter l’auteur, la pile technique et les liens GitHub autorisés.
- Montrer des captures réelles approuvées, réalisées avec un compte fictif ou revues pour retirer toute donnée privée. Distinguer les 69 expériences du cursus cible des cours effectivement publiés à une date vérifiable.
- Prévoir l’entrée vers la démo de SHOW-002. Tant qu’elle est absente, ne pas présenter de lien mort ni promettre une disponibilité immédiate. Préparer les points d’intégration de l’étude de cas et des langues.
- Utiliser des médias redimensionnés et différer ceux hors écran. Préserver la lecture et les actions au clavier, sur mobile et en mouvement réduit. Aucune connexion à l’API privée, aucune ouverture publique pendant ce ticket.

## Acceptation, tests et recette

La page explique le produit, son état et la contribution de l’auteur. Les liens fonctionnels et les médias sont traçables. Contrôler build statique, accès direct, clavier, focus, contraste, mouvement réduit, absence de débordement à 390 px, absence de requête privée et absence de données personnelles dans les captures ou le build. Livrer les captures du hero et des sections à 1440 × 900 et 390 × 844.
