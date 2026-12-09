# VIS-004 — Recette des quêtes orbitales

Les captures ont été réalisées dans Chromium 159, avec une copie du catalogue officiel et des réponses de progression simulées dans le navigateur. Les comptes et la progression de production ne sont pas utilisés.

| Capture | Observation |
| --- | --- |
| [Signaux du monde 01](signaux.png) | Six objets dans la scène. Les signaux précèdent la révélation, les marqueurs en cours et terminés gardent leur libellé et leur forme. |
| [Révélation d’une anomalie](revelee.png) | La sélection de Comète néon révèle sa silhouette et annonce « Anomalie révélée · Comète fluorescente ». |
| [Inspecteur](inspecteur.png) | Il présente la récompense prévue, le prérequis et le bouton d’accès selon l’état renvoyé par le serveur. |
| [Liste orbitale à 320 px](liste-320.png) | Six quêtes restent accessibles dans la vue compacte et au clavier. |
| [Index des quêtes à 320 px](quetes-320.png) | Les 17 fiches du catalogue restent présentes, avec leurs prérequis et leurs liens. |

## Rendu et mesures

Les cinq familles utilisent des formes SVG originales intégrées à la page. Les variantes sont déclarées dans `quest-model.ts`, par identifiant de quête, sans dépendance au cours ou à ses données de progression. Une entrée absente ou invalide utilise une balise secondaire. La carte borne à six le nombre d’objets secondaires visibles dans un système dense, et la liste conserve l’ensemble des activités. La révélation est propre à la vue courante. L’information de difficulté peut être affichée quand le catalogue propose une telle donnée.

| Vue locale | 95e percentile entre trames | Images externes des quêtes |
| --- | ---: | ---: |
| Monde 01, carte à 1 600 × 1 000 px | 16,8 ms | 0 |
| Monde 01, liste à 320 × 780 px | 16,7 ms | 0 |

Mesures indicatives par `requestAnimationFrame` dans Chromium sans affichage. En mode mouvement réduit, le test navigateur a vérifié la révélation au clavier et l’absence d’animation calculée à 320 px. Aucun débordement horizontal ni erreur JavaScript de page n’a été observé. La tentative de sélection d’une quête verrouillée conserve le bouton atelier désactivé.

## Parcours de recette

1. Dans la campagne, ouvrir le monde 01 avec une progression qui rend une quête facultative disponible. Dans la carte, sélectionner son signal avant de consulter l’inspecteur. Refaire la sélection au clavier dans la liste.
2. Comparer les états verrouillé, disponible, en cours et terminé. Vérifier les prérequis et l’accès à l’atelier sur un compte de recette.
3. Depuis `/quests`, utiliser le lien de retour au système et vérifier que l’activité ciblée est sélectionnée.
4. Activer la réduction des animations, puis refaire le parcours à 320 et 390 px.
