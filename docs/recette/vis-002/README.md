# Recette VIS-002 — Exploration et voyages interplanétaires

Captures produites avec le catalogue officiel 1.0.0 et des réponses de progression fictives dans Chromium. La recette automatisée distincte utilise l’API Fastify et PostgreSQL dans Compose avec un compte fictif.

## Carte et vues orbitales

- [Carte complète, 1600 px](carte-complete.png), [zoom 165 %](zoom-165.png) et [zoom 190 %](zoom-190.png)
- [Vue orbitale du monde des pixels](orbite-pixels.png) et [vue orbitale de Tetris](orbite-tetris.png)
- [Carte mobile](mobile-carte.png), [liste mobile](mobile-liste.png) et [orbite mobile](mobile-orbite.png)

La carte complète montre les routes explorées, accessibles et verrouillées et les états terminé, maîtrisé, en cours, disponible et verrouillé. Les titres restent contrastés au-dessus des nébuleuses.

## Première découverte et voyage

[Destination révélée](decouverte.png) → [départ](vol-depart.png) → [transit](vol-transit.png) → [approche](vol-approche.png) → [orbite](vol-arrivee.png).

Les images du voyage montrent une séquence de première découverte. Le parcours local a également vérifié un voyage ordinaire jusqu’à son terme, le passage immédiat, le rejeu, la préférence cinématique et le retour navigateur.

## Reproduire localement

- Démarrer l’environnement isolé selon le [README racine](../../../README.md). Ouvrir `/campaign`. Utiliser les boutons de zoom, puis les flèches quand la carte est focalisée, le panoramique à la souris ou le glissement sur écran tactile.
- Choisir une destination dans le sélecteur. « Centrer la destination » rapproche la caméra, « Ouvrir en orbite » ouvre immédiatement la fiche, et « Voyager » lance la séquence si le monde est accessible. Un clic ou Entrée sur une planète accessible lance aussi le voyage. Les clics modifiés gardent l’ouverture native du lien. Un monde verrouillé reste sélectionnable pour inspection, et son URL directe affiche le verrouillage sans donner accès à l’orbite ni à l’atelier.
- En recette isolée, afficher le monde suivant verrouillé avant de valider le boss. Recharger la carte avec le même compte pour constater la découverte. Passer la transition, revenir à la carte, rejouer puis annuler avec Échap. Refaire en mouvement réduit et avec la préférence Cinématiques désactivée.
- Lancer `pnpm test:e2e` ou choisir des ports libres avec `E2E_WEB_PORT=44073 E2E_API_PORT=44001 pnpm test:e2e`. Le parcours accessibilité inclut la validation métier du boss de la fixture.
