# SHOW-005 — Recette FR/EN, référencement et partage

Le conteneur de recette écoute sur `http://127.0.0.1:18084/`. Ouvrir `/en/` pour la version anglaise. La vitrine, l’étude de cas et la démo ont chacune une URL par langue. Le sélecteur conserve la section ou l’étape de démo quand elle est présente dans l’adresse. La médaille locale reste disponible dans l’autre langue.

| Langue | 1440 × 900 | 390 × 844 |
| --- | --- | --- |
| Français | [Accueil](accueil-fr-1440.png) | [Accueil](accueil-fr-390.png) |
| English | [Accueil](accueil-en-1440.png) | [Accueil](accueil-en-390.png) |

[Atelier anglais sur mobile](atelier-en-390.png) · [Aperçu local de la carte LinkedIn](apercu-linkedin.png)

## Vérifications

- Les six pages répondent directement et portent une langue, un titre, une description, une URL canonique et des liens `hreflang` réciproques. Sans JavaScript, l’en-tête complet reste présent et un résumé localisé s’affiche.
- `/sitemap.xml` contient les quatre pages de présentation et d’étude de cas. Les routes de démo portent `noindex,follow`. `/robots.txt` annonce le sitemap. Les routes privées continuent de renvoyer une 404 sur cette origine.
- Les métadonnées Open Graph pointent vers une carte JPEG de 1200 × 630, recomposée à partir des ressources planétaires VIS. Les deux langues ont leur titre, leur description et leur texte alternatif. L’aperçu reproduit une carte de lien à partir du HTML servi localement. Un test du rendu par LinkedIn et l’indexabilité réelle nécessitent le domaine public.
- Chromium a vérifié la navigation au clavier, le mouvement réduit, le basculement de langue à l’intérieur d’une section et le parcours tactile de l’atelier anglais jusqu’au musée français. Largeurs contrôlées à 320, 390 et 1440 px. La CSP et l’image Docker ont été vérifiées sur le build final.
- Les liens de l’auteur pointent vers le dépôt GitHub déjà utilisé dans la vitrine. Aucun profil professionnel supplémentaire n’a été ajouté.

## Mesures locales

Un chargement par taille et par langue dans Chromium, en contexte neuf, via Nginx et Docker sur la boucle locale, sans limitation de réseau. La mesure a été relevée après décodage du portrait et disponibilité des polices. Elle donne un ordre de grandeur local, hors réseau de production.

| Langue | Largeur | LCP observé | Corps HTTP encodés |
| --- | ---: | ---: | ---: |
| FR | 1440 px | 148 ms | 454 ko |
| EN | 1440 px | 68 ms | 454 ko |
| FR | 390 px | 100 ms | 374 ko |
| EN | 390 px | 84 ms | 374 ko |

La vitrine charge le format planétaire adapté à la largeur, diffère les captures hors écran et bénéficie de gzip pour les ressources texte. La carte sociale pèse environ 123 ko et n’est pas téléchargée lors du chargement normal de la vitrine.
