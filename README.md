# Simulation Academy

Build. Experiment. Discover.

Plateforme web gamifiée de SimulationLabs : 12 mondes, 69 expériences, 12 boss. Le prototype Singularity validé est dans `docs/prototype/index.html` (ouvrir dans le navigateur).

## Démarrage local

Prérequis : Node.js **22.23.5** (version de `.nvmrc`, utilisée en CI) et pnpm **10.34.9** (version de `packageManager`).

Sous WSL, avec nvm, préparer les versions depuis la racine du dépôt.

```bash
nvm install  # lit la version de .nvmrc et l’active
npm install --global pnpm@10.34.9
```

Dans chaque nouveau terminal, lancer `nvm use` depuis la racine pour retrouver cette version de Node et son pnpm. Utiliser `pnpm install --frozen-lockfile` pour les dépendances du workspace.

```bash
pnpm install --frozen-lockfile
pnpm dev
```

Ouvrir l’[accueil](http://127.0.0.1:5173/). Dans un autre terminal, vérifier l’API directement puis via le proxy Vite.

```bash
curl -i http://127.0.0.1:3001/api/health
curl -i http://127.0.0.1:5173/api/health
```

Les deux requêtes renvoient HTTP 200 et `{"status":"ok"}`. Le lancement local ne demande ni configuration ni service supplémentaire.

## Vérifications

```bash
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

Vite produit le site statique dans `apps/web/dist`. Après compilation, `pnpm --filter @simulation-academy/api start` lance la version JavaScript de l’API. Le proxy est configuré pour le développement local.

## Organisation

- `apps/web` contient l’accueil React et la configuration Vite.
- `apps/api` sépare la création de l’application Fastify et l’écoute réseau. Vitest vérifie la route de santé par injection HTTP.
- `packages/{domain,ui,content-schema,simulation-sdk}` réserve les frontières de modules. Ces packages compilent avec des déclarations TypeScript et commencent avec des exports vides.
- `.github/workflows/ci.yml` exécute les vérifications lors des push et des pull requests.

## Références

- [PDD](docs/PDD.md) : produit et règles métier.
- [Design Singularity](docs/DESIGN_SYSTEM.md) et [prototype validé](docs/prototype/index.html).
- [Architecture](docs/ARCHITECTURE.md), [roadmap](docs/ROADMAP.md), [backlog](docs/BACKLOG.md), [statut](docs/STATUS.md).
- [Instructions agents](AGENTS.md), [recette](docs/ACCEPTANCE.md), [décisions](docs/adr/0001-baseline.md).

Les cours officiels seront fournis séparément. Ne pas traiter les fixtures comme le vrai programme.
