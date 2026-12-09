# SHOW-002 — Recette de la démonstration

[Aperçu vidéo](parcours.webm) · [Carte](galaxie.png) · [Voyage](voyage.png) · [Système](systeme.png) · [Atelier](atelier.png) · [Musée](musee.png) · [Mobile](mobile.png)

Ouvrir `http://127.0.0.1:4188/demo/` depuis l’aperçu local du build Showcase. Sélectionner une destination dans la carte ou la liste, voyager et ouvrir la station. Charger la balise, avancer d’un pas ou démarrer, modifier le rayon, valider l’activité fictive et consulter le musée. Actualiser le musée, puis réinitialiser la démo pour retrouver le parcours initial. Les adresses directes se terminent notamment par `#aube`, `#cirrus`, `#atelier` et `#musee`.

## Ressources et isolation

- Aube et Cirrus sont des destinations fictives. Elles réutilisent deux portraits et le fond de la [collection VIS](../../visual/ASSET_LICENSES.md). Le cours, les critères et la pièce du musée sont propres à la démonstration. La validation n’accorde aucune récompense dans l’Académie.
- **Balise orbitale 1.0.0** est une simulation technique originale, explicitement autorisée par le Product Owner. Sa [source WAT](../../../apps/showcase/src/demo/orbital-beacon-1.0.0.wat) et son [binaire](../../../apps/showcase/src/demo/orbital-beacon-1.0.0.wasm) se trouvent dans Showcase. SHA-256 du binaire publié par le build : `035814c84b52f40523f94bd1cc9dfbec41cf71606fa19f7ff621ce660184843a`. Le module de 49 octets n’importe aucune fonction et expose uniquement `advance`. Le rendu relève du navigateur et réutilise le calcul de coordonnées du SDK.
- Le build embarque un seul binaire WASM, référencé explicitement. L’atelier charge son rendu Markdown et LaTeX à l’ouverture. Le binaire n’est demandé qu’au clic sur « Charger la simulation ». Le build ne consomme aucun catalogue ni projet de simulation personnel.
- La validation persiste sous une seule clé Showcase dans le navigateur. Si le stockage est refusé, elle reste utilisable pendant la session. La réinitialisation remet aussi la sélection, la vue et les contrôles de l’atelier à leur état initial.

## Vérifications

La recette Chromium a couvert le voyage animé, l’accès direct, la liste tactile à 390 px, le clavier, la priorité au mouvement réduit, le WASM absent puis invalide et le réessai, la médaille, la persistance et la réinitialisation, avec et sans stockage. Aucune requête vers une origine privée ou vers une API n’a été observée sur le parcours. La vidéo et les captures viennent du build local.
