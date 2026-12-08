# Direction artistique des systèmes planétaires

La planète VIS-001 reste l’astre dominant. Les expériences prennent la forme d’équipements techniques en orbite, à l’échelle de l’usage de la carte. Leur silhouette, leur fonction apparente et l’organisation de leurs matériaux les distinguent de loin. Les formes restent lisibles au-dessus des nébuleuses et les titres sont rendus en HTML.

| Monde 01 | Installation et référence visuelle |
| --- | --- |
| `exp-001` · Essaim de particules | Observatoire gyroscopique et groupe de particules cyan en mouvement apparent. Les anneaux encadrent leurs trajectoires. |
| `exp-002` · Feux d’artifice | Lanceur tripode en cuivre et panache corail. La gerbe rend visibles l’explosion et la dispersion. |
| `exp-003` · Voyage hyperspatial | Portail en losange et cadres emboîtés, avec un point de fuite violet pour la projection. |
| `exp-004` · Jeu de la vie | Table expérimentale inclinée en verre noir. Des cellules vertes forment un motif de glisseur. |
| `exp-005` · Nuée d’oiseaux | Sondes planeuses en formation. Leurs angles et leur espacement évoquent séparation, alignement et cohésion. |
| `exp-006` · Particle Sandbox | Banc hexagonal à cartouches interchangeables. Le cœur jaune et le module détaché signalent la modularité. |

Le monde 01 place les six stations le long d’un arc autour de la planète. Une bande inférieure conserve les branches facultatives et un repère distinct identifie le boss. La couleur, la forme des marqueurs et la légende distinguent les types. L’état d’accès reste explicitement inscrit sur chaque commande. Le moteur conserve des emplacements pour les futures illustrations de VIS-003 et VIS-004.

Les six illustrations originales ont été produites avec ImageGen intégré puis cadrées et exportées en WebP transparent 320 × 320 dans `apps/web/public/visual/stations/`. Elles sont destinées à SimulationLabs. Le cadrage préserve l’alpha de la source. Une sélection par ID stable garde l’illustration indépendante des données pédagogiques. Les autres mondes continuent d’utiliser leurs cartes actuelles jusqu’à validation de la direction du pilote.

## Sources de génération

Un prompt par installation, avec ce cadrage commun et la description correspondante.

> Original premium cinematic fully rendered orbital scientific game prop for Beyond the Stars. Isolated complete asset on genuinely transparent alpha, no background, no star field, no planet, no text, no marks, no floor, square composition fitting inside 84% of canvas. Strong iconic silhouette readable in a 76 pixel thumbnail, sophisticated physical materials with believable polished highlights and dimensional forms, refined space-industrial details, single bright focal region, graphite structure.

Les descriptions exactes sont consignées dans [les prompts du pilote](PROMPTS_SYSTEME_01.md).

## Généralisation VIS-002-H

Les mondes 02 à 12 utilisent 63 profils d’instruments dessinés pour les expériences du catalogue officiel 1.0.0. Chaque profil est indexé sur un ID explicite et possède un motif propre. Les palettes varient par famille et les pièces partagent un socle métallique. Les profils sont légers et rendus directement en SVG, avec leur nom d’installation dans la vue liste. Le monde 01 conserve ses six illustrations raster approuvées.

La distribution suit un arc adapté à la taille et au sens du système. Les systèmes les plus denses répartissent les stations horizontalement et décalent leurs hauteurs pour dégager les libellés. Les marqueurs du boss et des quêtes restent reliés uniquement aux prérequis réels. Les dépendances hors du monde restent affichées dans le détail. Les identités définitives des boss et des quêtes relèvent des tickets VIS-003 et VIS-004.

Voir [l’atlas et les captures](../recette/vis-002-systemes/README.md).
