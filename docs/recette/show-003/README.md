# SHOW-003 — Recette de l’étude de cas technique

- [Page complète à 1440 × 900](page-1440.png)
- [Page complète à 390 × 844](page-390.png)
- [Diagrammes d’architecture](architecture.png)
- [Diagrammes des chaînes de livraison](livraison.png)

Compiler avec `pnpm --filter @simulation-academy/showcase build` et servir l’aperçu avec `pnpm --filter @simulation-academy/showcase preview`. Ouvrir `http://127.0.0.1:4188/etude-de-cas/`. Depuis la vitrine, la page est disponible dans la navigation et la section Technologies. Au clavier, suivre le lien d’évitement, les ancres du sommaire, les références et le lien vers la démo. Chaque diagramme est une liste ordonnée avec une description en HTML. La présentation passe en une colonne sur petit écran.

## Sources et vérifications

| Éléments présentés | Sources vérifiées |
| --- | --- |
| Origine pédagogique et objectif produit | [PDD](../../PDD.md) |
| Monorepo, stockage et séparation application / démonstration | [Architecture](../../ARCHITECTURE.md), [ADR monorepo](../../adr/0004-monorepo-experiences.md), [vision Showcase](../../showcase/SHOWCASE_VISION.md) |
| Validation et idempotence | [Routes de progression](../../../apps/api/src/progression/routes.ts), [intégration PostgreSQL](../../../apps/api/tests/postgres.integration.ts) |
| Découverte, compilation et versions de simulation | [Outillage de découverte](../../../tooling/simulation/projects.mjs), [contrat de compilation](../../experiences/BUILD_CONTRACT.md), [publication](../../experiences/PUBLICATION.md), [workflow simulations](../../../.github/workflows/simulations.yml) |
| Chaînes indépendantes, hébergement et promotion | [Workflow plateforme](../../../.github/workflows/ci.yml), [workflow éditorial](../../../.github/workflows/content.yml), [CI/CD](../../deployment/CI_CD.md), [ADR déploiement sortant](../../adr/0007-deploiement-sortant.md) |
| Exécution côté navigateur et isolation | [ADR isolation Web](../../adr/0008-isolation-web.md), [recette SHOW-002](../show-002/README.md) |
| Perspectives Showcase | [Roadmap](../../ROADMAP.md#v12--showcase) |

Les sept références du site ont été vérifiées sur le dépôt public au commit de référence. Chromium a couvert la navigation clavier, le lien d’évitement, les accès directs, les listes sémantiques des six diagrammes, le retour vers la démo et l’absence de débordement à 1440, 390 et 320 px. Les requêtes sur le parcours local sont restées sur l’origine de Showcase.
