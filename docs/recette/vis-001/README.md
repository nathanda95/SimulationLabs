# Recette VIS-001 — Atlas planétaire

Les captures de l’application utilisent les titres du catalogue approuvé 1.0.0 avec des états de progression fictifs injectés en navigateur. Aucun compte réel n’a été utilisé.

- [Planche des douze planètes](planche.png)
- [Carte ordinateur](campagne-1440.png), [carte à 390 px](campagne-390.png), [liste mobile par défaut](liste-390.png)
- [Fiche ordinateur, mouvement réduit](monde-1440.png), [fiche mobile](monde-390.png)
- [Carte du prototype Singularity](prototype-local.png)

| Monde | Capture | Monde | Capture |
| --- | --- | --- | --- |
| 01 | [Pixels](world-01.png) | 07 | [Crossy Road](world-07.png) |
| 02 | [Physique](world-02.png) | 08 | [Vie](world-08.png) |
| 03 | [Évolution](world-03.png) | 09 | [Société](world-09.png) |
| 04 | [Cerveau](world-04.png) | 10 | [Océans](world-10.png) |
| 05 | [Geometry Dash](world-05.png) | 11 | [Hauteurs](world-11.png) |
| 06 | [Tetris](world-06.png) | 12 | [Sélection naturelle](world-12.png) |

La campagne conserve la carte centrale, le fond spatial sombre et les liens de progression du prototype. Les labels sont ceux du catalogue. Les signaux orbitaux distinguent les états et les commandes Carte/Liste conservent les mêmes destinations. Sur mobile, la liste reste la première vue et la carte se parcourt horizontalement.

Pour une recette locale, lancer la plateforme comme décrit dans le [README](../../../README.md) et ouvrir `/campaign`. Charger le manifeste officiel approuvé sur une instance isolée pour parcourir les douze IDs. Vérifier les mondes verrouillés par lien direct, le retour vers la carte, le clavier et l’accès à l’atelier selon les règles existantes. Réduire les mouvements dans les préférences système et vérifier le portrait. Refaire à 320 et 390 px. Les fixtures E2E contrôlent le repli et les règles de progression sans compte réel. Voir [mesures](../../visual/PERFORMANCE.md).
