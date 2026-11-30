# Architecture technique

## 8. Architecture technique recommandée **[PROPOSÉ]**

### 8.1 Choix pragmatiques

| Couche | Proposition | Motif |
|---|---|---|
| Frontend | React + TypeScript + Vite | Familiarité, rapidité de développement, excellent outillage |
| UI | Tailwind CSS + composants accessibles, design tokens | Cohérence et vitesse |
| État distant | TanStack Query ; état local limité | Cache, erreurs et synchronisation explicites |
| Backend | Node.js + TypeScript + Fastify | API typée, légère et extensible |
| Validation/contrats | Zod + schémas OpenAPI | Même structure entre API, front et contenu |
| Base | PostgreSQL + Drizzle ORM | Persistance, migrations et contraintes solides |
| Authentification | Sessions sécurisées par cookies HttpOnly | Web app classique ; GitHub dissocié de l'auth utilisateur |
| Contenus | MDX/Markdown + manifestes JSON/YAML validés | Versionnables dans Git, sans CMS prématuré |
| Visuels | Canvas 2D ; moteur WASM via Worker si pertinent | Résultats interactifs sans infrastructure lourde |
| Test | Vitest + Testing Library + Playwright | Unitaires, composants, E2E |
| Déploiement | Docker Compose, reverse proxy HTTPS, PostgreSQL sauvegardé | Simple sur VPS ou serveur personnel |
| CI | GitHub Actions lint/typecheck/test/build | Qualité avant déploiement |

**Non retenu pour le MVP :** microservices, Kubernetes, Redis par défaut, éditeur multi-langage à compilation distante, système de jobs complexe, reconnaissance automatique de la qualité scientifique du code.

### 8.2 Diagramme logique

```text
Navigateur
 ├─ React : QG, Campagne, Atelier, Musée, Carnet
 ├─ SimulationAdapter JS/WASM (Web Worker, Canvas)
 └─ Session / requêtes API
       │ HTTPS
       ▼
API Fastify
 ├─ Authentification / Profil
 ├─ Catalogue / Prérequis
 ├─ Progression / XP / Succès
 ├─ Carnet / Musée / Fichiers
 └─ Intégration GitHub (optionnelle)
       │
       ├── PostgreSQL (données et registres de récompenses)
       ├── Stockage d'objets (captures, bundles publiés) [ultérieur]
       └── GitHub API / Webhooks

Référentiel de contenu versionné ──(validation au build)──> Catalogue API
```

### 8.3 Monorepo proposé

```text
simulation-academy/
  apps/
    web/                  # React/Vite
    api/                  # Fastify
  packages/
    domain/               # Types, règles de progression, XP
    ui/                   # Composants et tokens de design
    content-schema/       # Manifestes et validation
    simulation-sdk/       # SimulationAdapter et chargement JS/WASM
  content/
    campaign.json         # 12 mondes / 69 expériences / 12 boss, fourni séparément
    worlds/               # Métadonnées de monde
    experiments/          # Descripteurs, cours plus tard
    quests/               # Quêtes annexes
  infra/
    docker/
  docs/
    PDD.md
    adr/
  .github/workflows/
  docker-compose.yml
```

Si le contenu n'est pas encore prêt, `content/campaign.json` contient **une structure de test explicitement fictive**, non présentée comme le vrai programme. La validation métier refuse un catalogue de production contredisant les totaux attendus 12/69/12 une fois activé.

## 9. Modèle de données initial

| Entité | Champs structurants | Remarques |
|---|---|---|
| `users` | `id`, `email`, `display_name`, `created_at` | Un compte ne dépend pas de GitHub |
| `profiles` | `user_id`, `preferences_json`, `last_seen_at` | Pas de streak punitive |
| `worlds` / `experiments` / `bosses` | `slug`, `title`, `content_version`, `prerequisites` | Catalogue issu du dépôt de contenu ; peut être projeté en DB ou lu côté serveur |
| `progress` | `user_id`, `node_id`, `status`, `started_at`, `completed_at` | Unique `(user_id,node_id)` |
| `medals` | `user_id`, `experiment_id`, `tier`, `awarded_at` | Un enregistrement unique par palier |
| `reward_events` | `id`, `user_id`, `reward_key`, `xp_delta`, `source_id`, `created_at` | `UNIQUE(user_id,reward_key)` ; source de vérité XP |
| `achievements` / `user_achievements` | `slug`, `criteria`, `user_id`, `awarded_at` | Récompenses une fois |
| `quests` / `quest_progress` | `slug`, `world_id`, `status`, `completed_at` | Non bloquantes |
| `research_notes` | `id`, `user_id`, `experiment_id?`, `body_md`, `updated_at` | Markdown et export |
| `museum_items` | `id`, `user_id`, `experiment_id?`, `title`, `visibility`, `published_version_id?` | Publication explicite |
| `museum_versions` | `id`, `item_id`, `preview_asset`, `artifact_ref`, `metadata_json` | Versions immuables |
| `github_connections` | `user_id`, `github_user_id`, `installation_id?`, `state` | Jetons secrets chiffrés hors de cette table ou en stockage protégé |
| `repository_links` | `id`, `user_id`, `node_id`, `repo_full_name`, `branch`, `path?` | Périmètre autorisé |
| `evidence` | `id`, `user_id`, `node_id`, `kind`, `uri`, `commit_sha?`, `created_at` | Preuves explicites, sans auto-notation |
| `activity_events` | `id`, `user_id`, `type`, `metadata_json`, `created_at` | Timeline, audit, télémétrie minimale |

**Règle d'intégrité :** le catalogue versionné fournit l'identité stable de chaque nœud (`slug`/`id`) ; les changements de contenu n'écrasent jamais silencieusement le progrès. Une migration du catalogue définit une table de correspondance lorsque l'identifiant change.

## 10. Contrats et règles métier critiques

### 10.1 API HTTP indicative **[PROPOSÉ]**

```text
GET    /api/me
GET    /api/campaign
GET    /api/worlds/:slug
GET    /api/experiments/:slug
GET    /api/progress
POST   /api/progress/:nodeId/start
POST   /api/experiments/:id/medals/:tier/claim
POST   /api/bosses/:id/complete
GET    /api/rewards
GET    /api/quests
POST   /api/quests/:id/complete
GET    /api/notes
POST   /api/notes
PATCH  /api/notes/:id
GET    /api/museum
POST   /api/museum/items
POST   /api/museum/items/:id/publish
GET    /api/github/connection
POST   /api/github/repositories/link
POST   /api/github/sync
POST   /api/github/webhooks
GET    /api/me/export
```

Les actions sensibles ont des contrôles d'appartenance (`user_id`) et des schémas d'entrée. Les endpoints `claim` représentent une **déclaration d'accomplissement appuyée par les règles du contenu**, pas une certification scientifique automatique.

### 10.2 Machine de progression

- `locked → available` : prérequis satisfaits.
- `available → in_progress` : l'utilisateur démarre.
- `available/in_progress → completed` : Bronze acquis.
- `completed → mastered` : Or acquis.
- Argent et Or n'effacent pas Bronze ; répéter un événement ne crédite pas de nouveau les XP.
- Le recalcul des prérequis est **transactionnel** avec la validation d'un boss ou d'une expérience.
- Un changement de version de contenu conserve les récompenses déjà obtenues, à moins d'une migration explicitement définie.

### 10.3 Autonomie et absence de GitHub

- Un utilisateur non connecté à GitHub peut consulter, apprendre, noter, enregistrer des médailles, participer aux quêtes et publier une image dans son musée.
- Un webhook non livré ou dupliqué ne change pas les XP.
- Une erreur WASM n'empêche pas l'enregistrement du carnet ni la lecture du cours.
- Une récompense gagnée reste acquise après une période d'absence.


## Stratégie de livraison
Contrats et règles dans packages/domain et content-schema ; API seule autorité sur les récompenses ; le runtime navigateur ne doit jamais pouvoir attribuer des XP directement. Les versions exactes des dépendances seront choisies et verrouillées à SA-001. Auth locale à préciser en SA-006 via ADR ; pas de mot de passe en clair. Développement local d’abord, déploiement public non inclus dans le kit. Pour WASM : artefacts de confiance, isolation adaptée, limites mémoire/temps, aucun secret dans le bundle.
