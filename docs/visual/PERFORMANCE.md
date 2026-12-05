# VIS-001 — Mesures locales

Mesures dans Chromium Playwright 159.0.8154.6 en mode headless, WSL2 Linux 6.6.87.2 sur AMD Ryzen 7 5700X. Deux builds Vite servis en preview sur la boucle locale, avant VIS-001 au commit `cd84627` et version VIS-001. Même manifeste 1.0.0 et réponses de progression simulées en navigateur, sans connexion ni donnée de compte. Viewports 1440 × 900 et 390 × 844 avec émulation tactile. La largeur 320 px a aussi été vérifiée pour le débordement horizontal.

Chaque ligne correspond à un échantillon de deux secondes, après décodage des portraits et démarrage éventuel de l’animation. « Images » correspond aux octets encodés des ressources planétaires, « trame p95 » aux écarts de `requestAnimationFrame`, « tâches » au delta `TaskDuration` CDP du processus de rendu, et « tas JS » à la lecture `JSHeapUsedSize` en fin d’échantillon.

| Scénario | Images, octets | Trame p95, ms | Tâches, ms | Tas JS, Mio | Canvas visibles |
| --- | ---: | ---: | ---: | ---: | ---: |
| Carte ordinateur avant VIS-001 | 0 | 16,8 | 31 | 3,2 | 0 |
| Carte ordinateur VIS-001 | 96 062 | 16,7 | 31 | 3,9 | 0 |
| Détail ordinateur avant VIS-001 | 0 | 16,7 | 33 | 3,3 | 0 |
| Détail ordinateur animé VIS-001 | 477 390 | 16,7 | 56 | 3,5 | 1 |
| Détail ordinateur réduit VIS-001 | 31 678 | 16,8 | 31 | 3,4 | 0 |
| Détail mobile avant VIS-001 | 0 | 16,7 | 34 | 3,2 | 0 |
| Détail mobile VIS-001 | 31 678 | 16,7 | 34 | 3,3 | 0 |
| Carte mobile VIS-001 | 96 062 | 16,7 | 41 | 3,7 | 0 |

La rotation est cadencée à 12 images/s et la page conserve les trames indiquées ci-dessus. L’atlas le plus lourd pèse 530 900 octets encodés. Un atlas décodé à 4 octets/pixel représente environ 10,1 Mio, estimation qui ne comprend ni les images statiques, ni les copies internes du navigateur. Les chiffres de tas JS ne couvrent pas les images. Il reste à évaluer la consommation GPU, la latence sur réseau mobile et les performances sur un téléphone physique.

Contrôles instrumentés séparés dans Chromium : 25 dessins en environ deux secondes avec une fiche visible, zéro après masquage simulé du document. Trois cycles de défilement hors écran, retour et sortie de la fiche ont confirmé la pause, la reprise et la disparition du Canvas. La perte du contexte, Canvas absent, l’échec réseau de l’atlas et le mouvement réduit laissent le portrait statique. La carte et la liste ne demandent aucun atlas.

## Itération artistique après recette en production

Nouvel échantillon de deux secondes dans Chromium 159.0.8154.6 sur le même poste WSL, avec Vite en développement, réponses locales et mêmes largeurs. Les mesures de trame indiquent l’intervalle du navigateur, distinct de la cadence de dessin de la planète. Les poids sont ceux des WebP encodés.

| Scénario | Images, octets | Trame p95, ms | Canvas visibles |
| --- | ---: | ---: | ---: |
| Carte ordinateur, 12 mondes | 146 880 | 16,7 | 0 |
| Fiche monde 01 animée | 583 300 | 16,7 | 1 |
| Carte mobile émulée, 12 mondes | 146 880 | 16,8 | 0 |
| Fiche monde 10 mobile émulée | 70 286 | 16,7 | 0 |

La carte reçoit environ 51 ko de plus que la première livraison pour des miniatures de 208 px, contre 144 auparavant. Le plus gros atlas passe de 530 900 à 512 152 octets malgré des cellules de 240 px, contre 192 auparavant. Sa surface décodée correspond à environ 10,55 Mio en RGBA, contre 10,13 Mio. La fiche du monde 01 reçoit environ 106 ko de plus qu’avant en combinant le portrait 640 px et l’atlas. Le profil de chargement reste à une seule séquence, uniquement dans le détail animé. Le contrôle automatique mobile confirme l’absence de requête d’atlas. Les portraits de 1200 px restent dans les preuves de recette. Les mesures de cette itération ne couvrent pas de téléphone physique ni de réseau mobile.

## Portraits illustrés

Mesures dans Chromium Playwright 159.0.8154.6 sur le même poste WSL, avec Vite en développement, catalogue officiel 1.0.0 et réponses de progression fictives. Échantillon de deux secondes après décodage, 1440 × 900 sur ordinateur et 390 × 844 avec émulation tactile et DPR 2 sur mobile.

| Scénario | Images précédentes, octets | Images illustrées, octets | Trame p95, ms |
| --- | ---: | ---: | ---: |
| Carte ordinateur, 12 mondes | 146 880 | 190 204 | 16,7 |
| Fiche monde 01 sur ordinateur | 583 300 | 138 226 | 16,7 |
| Carte mobile émulée, 12 mondes | 146 880 | 190 204 | 16,7 |
| Fiche monde 10 sur mobile émulé | 70 286 | 53 184 | 16,7 |

La carte ajoute environ 43 ko encodés pour les douze illustrations. Le détail ordinateur du monde 01 économise environ 445 ko avec le retrait de l’atlas. Le détail mobile du monde 10 économise environ 17 ko grâce à sa source dédiée. Il n’y a plus de décodage d’atlas ni de Canvas planétaire en production. Une transformation CSS anime au plus une image visible. Les versions de revue restent hors du build web. Les mesures ne couvrent pas de téléphone physique, de réseau mobile ni la consommation GPU.

## VIS-002 — Carte galactique et voyages

Même poste WSL, Chromium Playwright 159.0.8154.6, Vite local et catalogue officiel 1.0.0 avec progression de recette. Carte à 1600 × 1000, voyages à 1440 × 900 et 390 × 844. Mesure p95 des intervalles `requestAnimationFrame` après rendu, sur des échantillons d’environ une seconde. Le mobile est émulé.

| Scénario | Trame p95 | Ressources |
| --- | ---: | --- |
| Carte ordinateur au repos | 16,7–16,8 ms | 228 896 octets pour le fond et les douze vignettes |
| Carte mobile en mouvement réduit | 16,7 ms | 228 896 octets, même carte et aucune impulsion animée |
| Première découverte et approche | 16,7–16,8 ms | Le portrait de destination se charge à l’ouverture du voyage. Le fond et les vignettes sont réutilisables par le navigateur. |
| Deux trajets ordinaires ordinateur | 16,7 ms chacun | Sonde et trajectoire SVG, animations CSS |
| Deux trajets ordinaires mobile | 16,7 et 16,8 ms | Même séquence, avec portrait mobile |
| Accès orbital sans cinématique | 16,8 ms | 171 780 octets mesurés pour le fond et le portrait de Geometry Dash sur ordinateur |

Le coût d’image propre à la carte augmente de 38 692 octets par rapport à VIS-001, soit le fond. Le fond ne se charge pas si l’utilisateur reste en vue liste. Le zoom agrandit l’espace et modérément les portraits dans les limites des miniatures. En simulation locale, la perte de visibilité suspend l’impulsion, Échap ferme les deux trajets testés, et le retour navigateur ne déclenche aucune cinématique restante. Aucun contexte WebGL, atlas ou moteur d’animation externe. Ces observations ne mesurent ni la consommation GPU ni les performances sur téléphone physique.
