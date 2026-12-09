# Lecture des dépendances
Les nombres abrégés du PDD désignent SA-xxx. SA-015 requiert SA-006 à SA-014 inclus. Les tickets API authentifiés SA-007, SA-011, SA-012 et SA-013 requièrent aussi SA-006 ; SA-013 suppose l’atelier SA-009. SA-014 suppose SA-012 pour le résumé carnet si activé. SA-020 dépend également du catalogue officiel externe. Le traitement séquentiel SA-001 à SA-032 satisfait ces dépendances, sauf blocage externe. En cas de divergence, suivre l’ordre et documenter l’arbitrage.

## Nouvelle phase après le MVP

La reprise SA-016 à SA-032 suit le lot DEP. Dans le graphe, les flèches vont des prérequis vers leurs consommateurs et n’imposent pas de paralléliser.

```mermaid
flowchart TD
  SA004[SA-004] --> D6[DEP-006]
  SA015[SA-015] --> D6
  D6 --> D1[DEP-001]
  D6 --> D7[DEP-007]
  D1 --> D8[DEP-008]
  D7 --> D8
  D1 --> D3[DEP-003]
  D8 --> D3
  D1 --> D5[DEP-005]
  D7 --> D5
  D8 --> D5
  D3 --> D5
  D1 --> D2[DEP-002]
  D3 --> D2
  D5 --> D2
  D8 --> D2
  D2 --> D4[DEP-004]
```

DEP-001 prépare l’infrastructure hors exposition ; DEP-008 déploie des bundles en environnement isolé pour permettre les preuves de restauration et d’audit. DEP-002 automatise la promotion plateforme et coordonne la mise en ligne. Il n’y a pas de boucle entre audit et déploiement.

- SA-022 s’appuie sur les conventions d’identité de DEP-006.
- SA-024 et SA-026 s’appuient sur le registre de DEP-008.
- SA-028 utilise la synchronisation GitHub sortante à la demande. Une future réception de webhooks devra être cadrée séparément avec DEP-005.
- SA-029 requiert DEP-007/008 pour les résultats de compilation et de disponibilité, et SA-026 pour la navigation vers l’atelier. Le suivi des builds reste indépendant de la synchronisation GitHub de SA-028.
- SA-032 requiert une décision de visibilité distincte ; le domaine de production actuel reste privé.

Les dépendances détaillées par ticket figurent au [backlog](BACKLOG.md). Elles complètent les lots historiques du PDD.

## V1.1 — Beyond the Stars

```mermaid
flowchart TD
  V1[Simulation Academy V1.0 acceptée] --> V1A[VIS-001]
  V1A --> V2[VIS-002]
  V1A --> V3[VIS-003]
  V2 --> V3
  V1A --> V4[VIS-004]
  V2 --> V4
```

Le manifeste officiel approuvé est une entrée de VIS-001 pour les fiches et les identités finales, puis de chaque ticket pour les éléments du cursus qui lui sont propres. La version utilisée doit être consignée. Le candidat éditorial 1.1.0 suit sa validation indépendante.

La [roadmap](ROADMAP.md) place VIS-003 avant VIS-004. VIS-004 consomme le rendu et la navigation de VIS-001/002. Chaque lancement requiert une demande explicite et les dépendances acceptées dans [STATUS](STATUS.md).

## V1.2 — Showcase

```mermaid
flowchart TD
  V[VIS-001 à VIS-004 acceptés] --> S1[SHOW-001]
  S1 --> S2[SHOW-002]
  S1 --> S3[SHOW-003]
  S2 --> S4[SHOW-004]
  S3 --> S4
  D[DEP-001 / 002 / 004 / 005] --> S4
  S4 --> S5[SHOW-005]
  S5 --> P[Ouverture sur autorisation explicite]
  W[Version WASM explicitement autorisée] --> S2
```

SHOW-002 et SHOW-003 partagent le socle SHOW-001. L’ordre recommandé figure dans la [roadmap](ROADMAP.md#v12--showcase). Les exigences de séparation s’appliquent à tous les tickets. L’absence de simulation autorisée empêche la recette WASM publiable. L’autorisation de mise en ligne intervient après l’acceptation des tickets et couvre séparément l’ajout de la route Cloudflare.

### Amélioration du portfolio

SHOW-006 s’appuie sur SHOW-001, SHOW-003 et SHOW-005. SHOW-007 requiert SHOW-006 accepté, le socle de démonstration et d’isolation de SHOW-002/004/005 et les quatre VIS. La provenance du nouveau WASM doit être validée avant sa publication. SHOW-008 s’appuie sur SHOW-003/005/006 et suit SHOW-007 dans l’ordre recommandé. Le parcours et les limites de publication de chaque ticket sont définis dans le [backlog](BACKLOG.md).
