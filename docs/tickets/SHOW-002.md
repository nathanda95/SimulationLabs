# SHOW-002 — Démonstration interactive publique

Priorité P1 · taille XL · statut initial `pending`.

## Objectif et dépendances

Faire essayer la boucle de l’Académie sans compte. Dépend de SHOW-001 et des quatre VIS acceptés. Une simulation WASM et sa version doivent être explicitement autorisées pour la recette publiable. Voir la [vision](../showcase/SHOWCASE_VISION.md).

## Spécifications et contraintes

- Relier carte galactique, choix d’un monde, voyage et système planétaire. Réutiliser le rendu, la navigation et la vue liste VIS lorsque pertinent. Séparer les entrées de données et de navigation des composants avant leur réutilisation si nécessaire.
- Ouvrir un atelier de démonstration avec contenu fictif ou explicitement public. Rendre Markdown, extraits C++ autorisés, LaTeX et illustrations. Proposer une simulation WASM réelle et autorisée, chargée à la demande, avec contrôles et état d’échec ou d’indisponibilité.
- Permettre une validation fictive, une médaille de démonstration et la consultation d’un musée de démonstration. Distinguer visiblement ces états de la progression réelle.
- Conserver l’état de démo sur l’origine Showcase via le stockage navigateur. Prévoir restauration après actualisation, fonctionnement en mémoire si stockage indisponible et réinitialisation limitée aux données de démo, y compris les états visuels qui leur sont liés.
- Déclarer explicitement chaque bundle public par identité, version et provenance. Aucun export automatique du catalogue privé ou des simulations personnelles. Exclure les brouillons, solutions, carnet privé, données d’administration, comptes et progression réelle. Aucun appel vers l’Académie ni accès à PostgreSQL.

## Acceptation, tests et recette

Un visiteur peut voyager, lire, exécuter la simulation, recevoir la médaille, ouvrir le musée et remettre la démo à zéro sans inscription. Tester le parcours complet, les accès directs, la liste clavier, le tactile, le mouvement réduit, le WASM absent ou invalide, le stockage refusé et la réinitialisation. Contrôler les requêtes et l’artefact statique final. Rejouer les parcours privés affectés par une extraction de composants. Livrer des captures ordinateur et mobile et une courte démonstration du voyage jusqu’au musée.
