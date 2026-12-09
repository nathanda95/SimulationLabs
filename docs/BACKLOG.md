# Backlog canonique

Les 32 tickets SA du PDD sont conservés. Les huit tickets DEP s’intercalent après le MVP accepté et avant la reprise SA-016. Les tickets UI de la discussion sont intégrés aux SA correspondants pour éviter les doubles implémentations.

## Infrastructure et simulations

| ID | Priorité | Taille | Objet | Dépendances |
|---|---|---|---|---|
| [DEP-006](tickets/DEP-006.md) | P0 | M | Architecture des expériences et template C++ | SA-004, SA-015 |
| [DEP-001](tickets/DEP-001.md) | P0 | L | Infrastructure de production | DEP-006 |
| [DEP-007](tickets/DEP-007.md) | P0 | L | CI dynamique native et WebAssembly | DEP-006 |
| [DEP-008](tickets/DEP-008.md) | P0 | L | Publication, stockage et registre des simulations | DEP-001, DEP-007 |
| [DEP-003](tickets/DEP-003.md) | P0 | M | Sauvegarde et restauration | DEP-001, DEP-008 |
| [DEP-005](tickets/DEP-005.md) | P0 | M/L | Audit et sécurité de production | DEP-001, DEP-007, DEP-008, DEP-003 |
| [DEP-002](tickets/DEP-002.md) | P0 | L | CI/CD et déploiement automatique | DEP-001, DEP-003, DEP-005, DEP-008 |
| [DEP-004](tickets/DEP-004.md) | P1 | M | Supervision et logs | DEP-002 |

## Tickets fonctionnels

| ID | Priorité | Taille | Objet | Dépendances |
|---|---|---|---|---|
| [SA-001](tickets/SA-001.md) | P0 | S | Initialiser monorepo TypeScript, scripts dev/build/test/lint | — |
| [SA-002](tickets/SA-002.md) | P0 | M | Docker Compose local : web, API, PostgreSQL, migrations | SA-001 |
| [SA-003](tickets/SA-003.md) | P0 | S | Design tokens, layout, navigation, thème et mode réduit | SA-001 |
| [SA-004](tickets/SA-004.md) | P0 | M | Définir schéma de catalogue + fixtures fictives | SA-001 |
| [SA-005](tickets/SA-005.md) | P0 | M | Créer modèle de données et migrations de progression | SA-002,004 |
| [SA-006](tickets/SA-006.md) | P0 | M | Session/authentification et endpoint `/me` | SA-005 |
| [SA-007](tickets/SA-007.md) | P0 | M | Moteur des prérequis, états de nœud et tests unitaires | SA-004,005 |
| [SA-008](tickets/SA-008.md) | P0 | M | Page Campagne (carte/liste) et navigation vers un nœud | SA-003,007 |
| [SA-009](tickets/SA-009.md) | P0 | M | Page Atelier : rendu des blocs d'une expérience fictive | SA-003,004 |
| [SA-010](tickets/SA-010.md) | P0 | M | Composant simulation Canvas JS (run/pause/reset/paramètre) | SA-009 |
| [SA-011](tickets/SA-011.md) | P0 | M | Validation Bronze + registre d'XP idempotent | SA-005,007,009 |
| [SA-012](tickets/SA-012.md) | P0 | M | Carnet : créer/modifier/retrouver une note | SA-005,009 |
| [SA-013](tickets/SA-013.md) | P0 | M | Musée : créer et afficher une pièce avec miniature | SA-005,010 |
| [SA-014](tickets/SA-014.md) | P0 | S | QG : reprendre, dernière victoire, XP, prochaine action | SA-008,011,013 |
| [SA-015](tickets/SA-015.md) | P0 | M | Test E2E complet de la boucle utilisateur + CI | SA-006…014 |
| [SA-016](tickets/SA-016.md) | P1 | M | Argent/Or et détail des critères par palier | SA-011 |
| [SA-017](tickets/SA-017.md) | P1 | M | Boss : validation, déblocage de monde et tests | SA-007,011 |
| [SA-018](tickets/SA-018.md) | P1 | M | Quêtes secondaires et récompenses plafonnées | SA-011 |
| [SA-019](tickets/SA-019.md) | P1 | M | Succès et catalogue de compétences | SA-011,016,017 |
| [SA-020](tickets/SA-020.md) | P1 | M | Import d'un catalogue réel et contrôle 12/69/12 | SA-004,007 |
| [SA-021](tickets/SA-021.md) | P1 | M | Connexion GitHub facultative au monorepo officiel | SA-006 |
| [SA-022](tickets/SA-022.md) | P1 | S | Associer les commits du monorepo aux expériences | SA-021, DEP-006 |
| [SA-023](tickets/SA-023.md) | P1 | M | Carnet : recherche, liens et export Markdown/JSON | SA-012 |
| [SA-024](tickets/SA-024.md) | P1 | M | Musée : versions immuables, tags, recherche et visibilité | SA-013, DEP-008 |
| [SA-025](tickets/SA-025.md) | P1 | S | UX de reprise après absence, états vides et erreurs | SA-014 |
| [SA-026](tickets/SA-026.md) | P1 | M | Atelier : lecture WASM via registre et iframe isolée | SA-010, DEP-008 |
| [SA-027](tickets/SA-027.md) | P1 | M | Responsive mobile, clavier, accessibilité AA visée | SA-008,009,014 |
| [SA-028](tickets/SA-028.md) | P2 | L | GitHub App : synchronisation à la demande | SA-021, SA-022, DEP-005 |
| [SA-029](tickets/SA-029.md) | P2 | L | Suivi des builds et versions publiées dans l’interface | SA-026, DEP-007, DEP-008 |
| [SA-030](tickets/SA-030.md) | P2 | M | Gestion de contenu/prévisualisation et migrations de catalogue | SA-020 |
| [SA-031](tickets/SA-031.md) | P2 | M | Comparaison de versions/paramètres dans le musée | SA-024,026 |
| [SA-032](tickets/SA-032.md) | P2 | M | Musée : partage explicite sous réserve de décision d’exposition | SA-024 |

## Correspondance UI
| UI | SA |
|---|---|
| UI-001 à 003 | SA-003 |
| UI-004 | SA-014 |
| UI-005 à 006 | SA-008 |
| UI-007 | SA-009 |
| UI-008 | SA-010 |
| UI-009 à 010 | SA-011,016 |
| UI-011 | SA-013,024 |
| UI-012 | SA-012,023 |
| UI-013 à 014 | SA-018,019 |
| UI-015 à 016 | extensions ci-dessous |
| UI-017 | SA-027 |

## V1.1 — Beyond the Stars

| ID | Priorité | Taille | Objet | Dépendances |
| --- | --- | --- | --- | --- | --- |
| [VIS-001](tickets/VIS-001.md) | P1 | XL | Identité graphique des douze planètes | V1.0 acceptée |
| [VIS-002](tickets/VIS-002.md) | P1 | L | Exploration et voyages interplanétaires | VIS-001 |
| [VIS-003](tickets/VIS-003.md) | P1 | L | Mise en scène des boss, récompenses et identité sonore | VIS-001, VIS-002 |
| [VIS-004](tickets/VIS-004.md) | P1 | L | Satellites, anomalies et exploration secondaire | VIS-001, VIS-002 |

Voir la [direction artistique](visual/VISUAL_DIRECTION.md) et le [guide de reprise](visual/CODEX_START_VIS.md). Les statuts sont suivis dans [STATUS](STATUS.md).

## V1.2 — Showcase

| ID | Priorité | Taille | Objet | Dépendances |
| --- | --- | --- | --- | --- |
| [SHOW-001](tickets/SHOW-001.md) | P1 | L | Application statique et landing page publique | VIS-001 à VIS-004 |
| [SHOW-002](tickets/SHOW-002.md) | P1 | XL | Démonstration interactive sans compte | SHOW-001, WASM explicitement autorisé pour publication |
| [SHOW-003](tickets/SHOW-003.md) | P1 | M | Étude de cas technique | SHOW-001 |
| [SHOW-004](tickets/SHOW-004.md) | P1 | L | Séparation, sécurité et canal de publication dédié | SHOW-001 à SHOW-003, DEP-001/002/004/005 |
| [SHOW-005](tickets/SHOW-005.md) | P1 | M | FR/EN, SEO et valorisation professionnelle | SHOW-001 à SHOW-004 |
| [SHOW-006](tickets/SHOW-006.md) | P1 | M | Optimisation de la landing et présentation de l’auteur | SHOW-001, SHOW-003, SHOW-005 |
| [SHOW-007](tickets/SHOW-007.md) | P1 | XL | Démonstration immersive enrichie | SHOW-002, SHOW-004, SHOW-005, SHOW-006, VIS-001 à VIS-004 |
| [SHOW-008](tickets/SHOW-008.md) | P1 | L | Diagrammes et étude de cas approfondie | SHOW-003, SHOW-005, SHOW-006 |

Voir la [vision](showcase/SHOWCASE_VISION.md), le [guide de reprise](showcase/CODEX_START_SHOW.md) et les [statuts](STATUS.md). L’acceptation des quatre VIS s’applique à l’ensemble de la phase.
