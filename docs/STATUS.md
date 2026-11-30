# Suivi des implémentations

Préproduction : PDD rédigé, design et prototype validés par utilisateur. Fondations SA-001 acceptées.

États : pending, in_progress, ready_for_review, accepted, changes_requested, blocked. Seul utilisateur accepte.

| Ticket | implementation_status | Validation |
|---|---|---|
| SA-001 | accepted | Utilisateur, 30 novembre 2026 |
| SA-002 | ready_for_review | — |
| SA-003 | pending | — |
| SA-004 | pending | — |
| SA-005 | pending | — |
| SA-006 | pending | — |
| SA-007 | pending | — |
| SA-008 | pending | — |
| SA-009 | pending | — |
| SA-010 | pending | — |
| SA-011 | pending | — |
| SA-012 | pending | — |
| SA-013 | pending | — |
| SA-014 | pending | — |
| SA-015 | pending | — |
| SA-016 | pending | — |
| SA-017 | pending | — |
| SA-018 | pending | — |
| SA-019 | pending | — |
| SA-020 | pending | — |
| SA-021 | pending | — |
| SA-022 | pending | — |
| SA-023 | pending | — |
| SA-024 | pending | — |
| SA-025 | pending | — |
| SA-026 | pending | — |
| SA-027 | pending | — |
| SA-028 | pending | — |
| SA-029 | pending | — |
| SA-030 | pending | — |
| SA-031 | pending | — |
| SA-032 | pending | — |

## Journal
### Initialisation du kit
Documentation assemblée, prototype conservé. Aucun test applicatif exécuté dans ce kit.

### Modèle de livraison
Ticket / date / fichiers / décisions / commandes et résultats / recette / limites / état / validation utilisateur.

### SA-001 — 30 novembre 2026

- **Fichiers** : configuration du workspace à la racine et lockfile pnpm, `apps/web/`, `apps/api/`, les quatre squelettes `packages/*/`, `.github/workflows/ci.yml`, `README.md`, ADR-0002 et captures de recette.
- **Décisions** : Node.js 22.23.5, pnpm 10.34.9, modules ESM, TypeScript strict, proxy Vite local. Voir [ADR-0002](adr/0002-outillage-monorepo.md).
- **Vérifications locales** : `pnpm format` exécuté, puis `pnpm install --frozen-lockfile`, `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test` et `pnpm build` réussis depuis une copie sans `node_modules` ni `dist`. Vitest : 1 test réussi (HTTP 200, JSON et corps exact via injection Fastify). `git diff --check` et `git diff --exit-code -- docs/prototype/index.html` réussis.
- **Recette** : lancer `pnpm dev` et ouvrir `http://127.0.0.1:5173/`. Appeler `curl -i http://127.0.0.1:3001/api/health` et `curl -i http://127.0.0.1:5173/api/health`. Les deux services ont démarré et les deux URL de santé ont renvoyé HTTP 200 et `{"status":"ok"}`. Le JavaScript compilé, lancé par `node apps/api/dist/server.js`, a également servi cette réponse.
- **Recette visuelle** : comparé au QG du prototype dans Chromium à 1440×900 et 390×844. L’accueil reprend les contrastes, la palette et le motif orbital avec une composition statique centrée. Vérifié aux deux tailles : HTTP 200, titre de niveau 1, état de campagne, absence d’erreur JavaScript et de défilement horizontal. Captures [ordinateur](recette/sa-001/accueil-1440x900.png) et [mobile](recette/sa-001/accueil-390x844.png).
- **Limites** : accueil statique avec illustration CSS et polices système de repli. La CI est configurée ; son exécution sur GitHub reste à vérifier.
- **État** : `accepted` le 30 novembre 2026. Toutes les vérifications locales sont passées et l’utilisateur a validé le ticket. Première exécution de GitHub Actions à vérifier après le push.

#### Suivi WSL

Node.js 22.23.5 installé via `nvm install` et pnpm 10.34.9 installé dans cette version de Node. Le README documente l’activation par `nvm use` dans les nouveaux terminaux. Installation verrouillée, formatage, lint, typecheck, Vitest (1 test) et build revérifiés dans le dépôt de travail. Aucun `package-lock.json` trouvé après la tentative d’installation avec npm.

### SA-002 — 30 novembre 2026

- **Fichiers** : `docker-compose.yml`, Dockerfiles web/API dans `infra/docker/`, `.dockerignore`, `.env.example`, configuration de l’écoute Fastify et du proxy Vite, script `db:migrate`, types Node pour la configuration Vite, lockfile et README.
- **Décisions** : Node 22.23.5, pnpm 10.34.9, PostgreSQL 17.9. Volume nommé `postgres-data`. Ports 5173 et 3001 publiés sur la boucle locale, PostgreSQL accessible sur le réseau Compose à `db:5432`. Le mot de passe PostgreSQL est fourni localement. `docker compose --env-file .env.example config --quiet` a refusé le mot de passe vide comme prévu ; `git check-ignore -q .env` a confirmé l’exclusion Git.
- **Vérifications pnpm** : `pnpm format`, `pnpm install --frozen-lockfile`, `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test` (1 test réussi) et `pnpm build` réussis. `pnpm dev` testé hors conteneurs avec accueil HTTP 200 et santé HTTP 200 directement et via Vite. `git diff --check` et vérification de l’intégrité du prototype réussis.
- **Recette Compose** : Docker Desktop (moteur 28.3.3, Compose 2.39.2) depuis Windows, sur le dépôt WSL et avec un projet Compose isolé. `docker compose config --quiet` et `docker compose up --build --wait` réussis. Les trois services étaient `healthy` ; PostgreSQL était sain avant le démarrage de l’API, puis l’API avant le web. Accueil HTTP 200 et réponses `{"status":"ok"}` sur les deux URL de santé. Connexion TCP réussie du conteneur API à `db:5432`. La commande `docker compose exec api pnpm --filter @simulation-academy/api db:migrate` a affiché « Aucune migration disponible. ».
- **Persistance** : marqueur SQL `SA-002` relu après `docker compose restart` et après `docker compose down` suivi de `docker compose up --wait`. Le projet et le volume isolés de recette ont été retirés ensuite. Les commandes de reproduction et les ports figurent dans le README.
- **Limites** : les sources sont intégrées aux images de développement, à reconstruire après modification. Le mode `pnpm dev` conserve le rechargement local. La communication API–PostgreSQL a été testée au niveau TCP ; la commande de migration n’applique aucun schéma.
- **État** : `ready_for_review`. Validation utilisateur en attente.
