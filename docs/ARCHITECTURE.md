# Architecture technique

## Architecture constatée au jalon MVP

| Couche | Implémentation au commit `e7d16ef` |
|---|---|
| Web | React/Vite, TypeScript, CSS et composants Singularity partagés ; requêtes HTTP avec fetch |
| API | Fastify, services de session, progression, carnet, musée privé et synthèse QG |
| Données | PostgreSQL/Drizzle, trois migrations, XP transactionnel et magasin filtré par propriétaire |
| Catalogue | Chargé par l’API et validé par Zod ; fixture locale et contrat de production 12/69/12 |
| Simulation | Démo Canvas JS et calcul orbital dans `simulation-sdk` ; aucun chargeur C++/WASM publié |
| Auth | CLI de création des comptes, sessions en DB, cookies HttpOnly, contrôles d’origine, GitHub optionnel |
| Exploitation | Compose local, API watch et proxy Vite ; health HTTP simple et healthcheck SQL du conteneur DB |
| CI | Workflow GitHub Actions qualité et Chromium, avec Compose et DB de test isolés |

Le musée dispose d’un modèle de version/référence d’artefact, tandis que le MVP expose des pièces privées à miniature connue. Aucune chaîne GHCR, sauvegarde de production ni intégration GitHub utilisateur n’est en place.

## Cible de production validée

```text
Navigateur → HTTPS Cloudflare Access → Tunnel sortant → Nginx
  Plateforme React → /api → Fastify → PostgreSQL privé
  Origine dédiée → service statique privé → volume des bundles vérifiés
GitHub Actions → GHCR privé ← récupération sortante par systemd
  Promotion web/API et promotion par simulation indépendantes
```

Le dépôt officiel conserve `apps/`, `packages/`, `content/` et `infra/docker/`. Les répertoires cibles `experiences/`, `templates/cpp-raylib/`, `tooling/simulation/` et `infrastructure/production/` sont ajoutés lors des tickets concernés. Le catalogue garde les identifiants stables et les règles pédagogiques, GitHub fournit des preuves facultatives, et le registre fournit des versions techniques. L’API demeure seule autorité sur les récompenses.

- [Production et prérequis](deployment/PRODUCTION.md), [CI/CD](deployment/CI_CD.md) et [sauvegarde](deployment/BACKUP_RESTORE.md).
- [Projets](experiences/PROJECT_STRUCTURE.md), [contrat de build](experiences/BUILD_CONTRACT.md) et [publication](experiences/PUBLICATION.md).
- ADR validées [monorepo](adr/0004-monorepo-experiences.md), [compilation](adr/0005-compilation-cpp-wasm.md), [stockage](adr/0006-stockage-simulations.md), [déploiement](adr/0007-deploiement-sortant.md) et [isolation](adr/0008-isolation-web.md).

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

Les tickets DEP apportent composition de production, compilation, stockage, protections et exploitation. Les tickets SA apportent les usages de l’atelier, du musée et de GitHub. Les contrats HTTP et le modèle de données qui suivent le MVP restent indicatifs dans les sections métier ci-dessus. Voir [l’ordre de réalisation](ROADMAP.md) et [les conditions de mise en ligne](ACCEPTANCE.md).

## Canal éditorial des cours

Le catalogue structurel v1 reste autonome. Le serveur lit les métadonnées, Markdown et références d’assets à partir d’une racine éditoriale optionnelle. L’API présente les états sans exposer les brouillons et contrôle lecture, démarrage et validation. L’atelier charge le rendu Markdown à la demande. Les preuves, les médailles et les récompenses restent dans le registre métier.

Les artefacts éditoriaux sont promus séparément des images et des bundles WASM. Le même validateur précontrôle les contenus avec le binaire actuellement en production. Voir le [contrat](content/CONTENT_CONTRACT.md) et le [canal CI/CD](deployment/CI_CD.md#canal-éditorial-sa-020-a2).

## Rendu planétaire de la campagne

VIS-001 ajoute des ressources planétaires originales et un lecteur de rotation indépendant de la progression. Le graphe, les liens, l’état de publication et les indicateurs continuent d’utiliser les données existantes. Voir [ADR-0009](adr/0009-rendu-planetaire.md) et [architecture du rendu](visual/RENDERING_ARCHITECTURE.md).

## Exploration galactique VIS-002

La carte superpose fond raster, tracés SVG et liens HTML. Douze coordonnées artistiques de référence sont associées aux IDs des mondes validés, avec disposition de repli pour une fixture ou un nouvel ID. Les arêtes proviennent exclusivement des prérequis de boss projetés sur leur monde d’origine. La caméra utilise le défilement natif et la surface redimensionnée, avec boutons de zoom, recentrage, panoramique et vue liste. Le même graphe métier reste utilisable sans animation.

Les voyages sont des présentations à durée bornée avant une navigation par lien direct. La sonde suit une trajectoire canonique cadrée sur l’origine et la destination. Le départ existe lorsqu’une arête canonique fournit son origine, et le cas initial prend la forme d’une approche depuis l’espace. L’annulation, le passage immédiat, la sortie de page et le mouvement réduit arrêtent la séquence. Aucun événement de transition n’est envoyé au moteur de progression.

La découverte compare une observation verrouillée et un état accessible fourni par le serveur. Le journal de présentation est local au navigateur et indexé par compte, mode et version de catalogue. Un navigateur sans observation préalable initialise son état sans annoncer les mondes déjà ouverts. Le rejeu est explicite et réutilisable après consommation de l’annonce. Le choix des cinématiques est conservé dans le navigateur. Les médailles de la vue orbitale sont lues dans l’API de trophées à l’ouverture du volet.

Voir [recette et captures](recette/vis-002/README.md), [performances](visual/PERFORMANCE.md) et [ressources](visual/ASSET_LICENSES.md).

## V1.2 — Showcase

Vitrine et démo statiques isolées dans `apps/showcase`, sur le domaine public dédié `showcase.nathanda95.fr`. Les composants et ressources graphiques réutilisables sont partagés selon les besoins. L’Académie reste sur son origine privée avec son routage et son authentification actuels. Voir la [décision d’architecture Showcase](showcase/SHOWCASE_VISION.md).
