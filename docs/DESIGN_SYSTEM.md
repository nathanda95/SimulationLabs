# Singularity — référence graphique validée
Direction artistique approuvée par l'utilisateur, prototype HTML approuvé : `prototype/index.html`. Préserver l'exploration planétaire comme signature. Inspirations : Outer Wilds (curiosité), Astroneer (science ludique), Dead Cells (progression), Factorio (systèmes), TRON (interfaces), Noita (physique). Ne pas reproduire leurs assets.

## Tokens
| Token | Valeur |
|---|---|
| background | #080D16 |
| surface | #101827 |
| raised | #192437 |
| border | #2B3B50 |
| primary | #38D9F5 |
| discovery | #A78BFA |
| success | #34D399 |
| warning | #FFAD42 |
| danger | #F87171 |
| text | #F1F5F9 |
| muted | #94A3B8 |
| locked | #64748B |
| bronze | #CD8B55 |
| silver | #C5D2E2 |
| gold | #FACC15 |

Space Grotesk (titres), Inter (texte), JetBrains Mono (code/métriques). Rayons 6/10/16 px ; grille d'espacement proposée 4/8/12/16/24/32. CSS variables dans packages/ui, Tailwind branché sur tokens. Radix, Lucide, Motion et XYFlow proposés ; Storybook souhaité, non bloquant pour MVP.

## Écrans
- QG `/dashboard` : sidebar, XP, héro mission à reprendre, 4 statistiques, dernières créations, quête courte. Aucun streak punitif.
- Campagne `/campaign` : 12 planètes stylisées, connexions, sélection, légende ; `/campaign/:worldId` graphe data-driven, nœuds expérience, branches violettes facultatives, boss orange, panneau détail/prérequis/médailles. Vue liste équivalente accessible.
- Atelier `/lab/:experienceId` : entête et sauvegarde, onglets Mission/Cours/Simulation/Défis/Carnet/Mon code, viewport et contrôles pause/reset/vitesse/plein écran, paramètres, métriques, panneau objectifs/indices/médailles. Pas de code solution.
- Musée `/museum` : galerie, miniatures, versions et lancement démo. Carnet `/journal` : notes liées, hypothèses/observations. `/skills`, `/quests`, `/achievements`, `/settings` : progression, défis, intégrations.

## Composants
AppShell, Sidebar, MobileNavigation, Button, Card, Dialog, ProgressBar, Medal, XPBar, AchievementToast, RewardSequence, WorldNode, ExperienceNode, BossNode, CampaignGraph, SimulationViewport, SimulationToolbar, ParameterSlider, MetricDisplay. Utiliser des composants accessibles avec état focus et labels ; aucune information portée seulement par la couleur.

## Responsive / motion
<640 px colonne unique/navigation basse ; 640–1023 panneaux repliables ; 1024–1439 desktop ; >=1440 atelier étendu. Clavier, zoom, contraste AA visé à vérifier, reduced motion. Récompenses courtes et ignorables, audio optionnel désactivable. Les animations de voyage, planètes distinctes, satellites et séquences de boss sont des extensions, pas des prérequis MVP.

## Recette visuelle
Comparer aux pages du prototype à 1440x900 et 390x844 : hiérarchie, palette, densité, carte spatiale, atelier et récompenses. Fournir captures si possible. Les valeurs de démo ne sont pas des décisions métier. Les illustrations originales finales restent à produire.

## Beyond the Stars

VIS-001 applique la [direction artistique](visual/VISUAL_DIRECTION.md) et [l’atlas planétaire](visual/PLANET_ART_BIBLE.md). Les signaux orbitaux ont un libellé d’état et le portrait fixe accompagne la carte, la liste et la fiche avec mouvement réduit. Le prototype demeure la référence de hiérarchie et de palette.

VIS-002 étend Singularity avec un champ stellaire traversé par une nébuleuse en diagonale, des routes courbes à intensité variable et des contrôles de caméra en HTML. La carte et la fiche orbitale conservent les douze illustrations approuvées. Le fond, les trajectoires et les signaux se superposent à des labels textuels stables. Sur mobile, la liste est présentée en premier.
