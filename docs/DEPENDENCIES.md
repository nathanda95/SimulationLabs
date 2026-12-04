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
