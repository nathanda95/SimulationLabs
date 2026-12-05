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
