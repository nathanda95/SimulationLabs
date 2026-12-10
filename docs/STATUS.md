# Suivi des implémentations

MVP SA-001 à SA-015 accepté. Cadrage de la phase production et simulations validé par le Product Owner le 1er décembre 2026.

États : pending, in_progress, ready_for_review, accepted, changes_requested, blocked. Seul utilisateur accepte.

| Ticket | implementation_status | Validation |
|---|---|---|
| SA-001 | accepted | Utilisateur, 30 novembre 2026 |
| SA-002 | accepted | Utilisateur, 30 novembre 2026 |
| SA-003 | accepted | Utilisateur, 30 novembre 2026 |
| SA-004 | accepted | Utilisateur, 1er décembre 2026 |
| SA-005 | accepted | Utilisateur, 1er décembre 2026 |
| SA-006 | accepted | Utilisateur, 1er décembre 2026 |
| SA-007 | accepted | Utilisateur, 1er décembre 2026 |
| SA-008 | accepted | Utilisateur, 1er décembre 2026 |
| SA-009 | accepted | Utilisateur, 1er décembre 2026 |
| SA-010 | accepted | Utilisateur, 1er décembre 2026 |
| SA-011 | accepted | Utilisateur, 1er décembre 2026 |
| SA-012 | accepted | Utilisateur, 1er décembre 2026 |
| SA-013 | accepted | Utilisateur, 1er décembre 2026 |
| SA-014 | accepted | Utilisateur, 1er décembre 2026 |
| SA-015 | accepted | Utilisateur, 1er décembre 2026. Première exécution GitHub Actions à vérifier |
| DEP-006 | accepted | Utilisateur, 1er décembre 2026 |
| DEP-001 | accepted | Utilisateur, 1er décembre 2026 |
| DEP-007 | accepted | Utilisateur, 1er décembre 2026. Première exécution GitHub Actions à vérifier |
| DEP-008 | accepted | Utilisateur, 1er décembre 2026. GHCR et Access restant à valider |
| DEP-003 | accepted | Utilisateur, 1er décembre 2026 |
| DEP-005 | accepted | Utilisateur, 2 décembre 2026 |
| DEP-002 | accepted | Utilisateur, 2 décembre 2026 |
| DEP-004 | accepted | Utilisateur, 2 décembre 2026 |
| SA-016 | accepted | Utilisateur, 2 décembre 2026 |
| SA-017 | accepted | Utilisateur, 2 décembre 2026 |
| SA-018 | accepted | Utilisateur, 2 décembre 2026 |
| SA-019 | accepted | Utilisateur, 2 décembre 2026 |
| SA-020 | accepted | Utilisateur, 2 décembre 2026 |
| SA-020-A | accepted | Utilisateur, 2 décembre 2026 |
| SA-020-A2 | accepted | Utilisateur, 2 décembre 2026 |
| SA-020-B | accepted | Utilisateur, 2 décembre 2026 |
| SA-020-C | accepted | Utilisateur, 2 décembre 2026 |
| SA-021 | accepted | Utilisateur, 4 décembre 2026 |
| SA-022 | accepted | Utilisateur, 4 décembre 2026, recette en production |
| SA-023 | accepted | Utilisateur, 4 décembre 2026, recette en production |
| SA-024 | accepted | Validation du Product Owner le 4 décembre 2026. Historique, tags, recherche et build épinglé vérifiés. |
| SA-025 | accepted | Validation du Product Owner le 4 décembre 2026. Reprise, premier parcours et réessais vérifiés. |
| SA-026 | accepted | Validation du Product Owner le 4 décembre 2026. Résolution des sources et lecteur isolé vérifiés. |
| SA-027 | accepted | Validation du Product Owner le 4 décembre 2026. Parcours à 390 et 320 px vérifié. |
| SA-028 | accepted | Validation du Product Owner le 4 décembre 2026. Synchronisation à la demande et isolation vérifiées. |
| SA-029 | accepted | Validation du Product Owner le 4 décembre 2026. Tentatives, dernier build et isolation vérifiés. |
| SA-030 | accepted | Validation du Product Owner le 4 décembre 2026. Aperçu, migration et repli testés. |
| SA-031 | accepted | Validation du Product Owner le 4 décembre 2026. Écarts et données incompatibles vérifiés. |
| SA-032 | accepted | Recette publique validée par le Product Owner le 4 décembre 2026. Miniature du musée reportée. |
| VIS-001 | accepted | Direction artistique et intégration validées par le Product Owner le 5 décembre 2026 ; recette technique revue |
| VIS-002 | accepted | Validation du Product Owner le 8 décembre 2026 |
| VIS-003 | accepted | Validation du Product Owner le 9 décembre 2026 |
| VIS-004 | accepted | Validation du Product Owner le 9 décembre 2026 |
| SHOW-001 | accepted | Validation du Product Owner le 9 décembre 2026 |
| SHOW-002 | accepted | Validation du Product Owner le 9 décembre 2026 |
| SHOW-003 | accepted | Validation du Product Owner le 9 décembre 2026 |
| SHOW-004 | accepted | Validation du Product Owner le 9 décembre 2026 |
| SHOW-005 | accepted | Validation du Product Owner le 9 décembre 2026 |
| SHOW-006 | accepted | Validation du Product Owner le 9 décembre 2026 |
| SHOW-007 | accepted | Validation du Product Owner le 9 décembre 2026 |
| SHOW-008 | accepted | Validation du Product Owner le 10 décembre 2026 |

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
- **État** : `accepted` le 30 novembre 2026. L’utilisateur a confirmé la réussite de sa recette locale et accepté le ticket.

### SA-003 — 30 novembre 2026

- **Fichiers** : `packages/ui/` (tokens, styles, polices, composants et tests), `apps/web/` (catalogue `/ui`, thème Tailwind et lien depuis l’accueil), lockfile, README et captures dans `docs/recette/sa-003/`.
- **Décisions** : palette officielle partagée en variables CSS, reliée à Tailwind. Space Grotesk, Inter et JetBrains Mono sont embarquées via Fontsource. Le shell utilise une barre latérale sur ordinateur et une navigation basse sous 768 px. Les exemples de secteurs, de progression et de récompenses sont fictifs. Les composants exposent l’état via des libellés, des formes et des attributs d’accessibilité.
- **Qualité** : `pnpm format`, `pnpm install --frozen-lockfile`, `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test` (4 tests, dont 3 composants et 1 API) et `pnpm build` réussis. `git diff --check` et contrôle d’intégrité du prototype réussis.
- **Recette** : lancer `pnpm dev` et ouvrir `http://127.0.0.1:5173/ui`. Dans Chromium, comparaison avec la campagne du prototype à 1440×900 et 390×844. Les trois polices ont été chargées. Aucun débordement horizontal ni erreur JavaScript. Vérifiés aux deux tailles : navigation et lien d’évitement au clavier, anneau de focus visible, sélection orbitale, secteur verrouillé ignoré à la tabulation, message de statut, fermeture de la récompense au clavier et restitution du focus. L’animation est passée de 300 ms à 0 ms avec `prefers-reduced-motion`. Aucune violation dans les règles WCAG 2.0/2.1 A/AA exécutées par axe-core sur le catalogue.
- **Captures** : [catalogue ordinateur](recette/sa-003/catalogue-1440.png), [catalogue mobile](recette/sa-003/catalogue-390.png), [aperçu de récompense](recette/sa-003/recompense-1440.png).
- **Non-régression SA-001 et SA-002** : les ports hôte habituels étaient déjà occupés. Recette web native sur 15173 avec API isolée sur `127.0.0.2:3001` : accueil et santé directe/proxy réussis. Projet Compose isolé sur 25173 et 23001 : `config --quiet`, `up --build --wait`, trois services `healthy`, HTTP 200 pour l’accueil, le catalogue et la santé directe/proxy. `db:migrate` affiche « Aucune migration disponible. ». Le marqueur SQL a été conservé après `restart`. Le projet de recette et son volume ont été retirés.
- **Limites** : le catalogue utilise des données en mémoire pour ses interactions de démonstration. L’audit automatisé couvre le catalogue dans Chromium.
- **État** : `accepted` le 30 novembre 2026. L’utilisateur a validé le catalogue après vérification sur son instance Compose.

### SA-004 — 1er décembre 2026

- **Fichiers** : `packages/content-schema/` (contrat Zod et tests), `content/campaign.json`, `pnpm-lock.yaml` et README.
- **Décisions** : format `schemaVersion: 1`, version du contenu au format `MAJEUR.MINEUR.CORRECTIF`, IDs slug uniques dans le catalogue. Le consommateur choisit explicitement le mode et le schéma vérifie le marqueur du document. La production exige 12 mondes, 69 expériences et 12 boss. Chaque monde a un boss ; les transitions entre mondes pointent vers des boss. La validation du graphe tient compte de l’appartenance au monde et empêche les quêtes de bloquer la campagne.
- **Vérifications** : formatage ciblé avec `pnpm exec prettier --write packages/content-schema content`, puis `pnpm install --frozen-lockfile`, `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test` (14 tests réussis, dont 10 catalogue), `pnpm build`, `git diff --check` et contrôle d’intégrité du prototype réussis.
- **Recette** : `pnpm exec vitest run packages/content-schema/tests/catalog.test.ts` a validé le parsing, les erreurs sur les IDs et références, la détection des cycles et les deux modes. En important le package compilé depuis Node, le manifeste a été accepté en mode fixture (1 monde, 2 expériences, 1 boss, 1 quête) et refusé en mode production (erreurs sur le mode et les trois totaux).
- **Limites** : le contrat valide des données déjà chargées. Le catalogue officiel et le chargement dans l’API ou l’interface relèvent des tickets suivants.
- **État** : `accepted` le 1er décembre 2026. L’utilisateur a confirmé que tous les tests passent et a validé le ticket.

### SA-005 — 1er décembre 2026

- **Fichiers** : schéma, migration et dépôt sous `apps/api/src/db/` et `apps/api/drizzle/`, configuration Drizzle Kit, script de migration, test PostgreSQL, configuration de connexion Compose, lockfile et README.
- **Décisions** : sept tables avec UUID, clés étrangères et contraintes uniques. Les IDs de catalogue restent des slugs textuels issus de SA-004. Une pièce est privée par défaut et sa version publiée doit lui appartenir. Le dépôt filtre les lectures et la mise à jour des notes par propriétaire. Le journal Drizzle et un verrou consultatif PostgreSQL permettent de répéter la migration, y compris avec deux commandes concurrentes.
- **Vérifications** : `pnpm install --frozen-lockfile`, `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test` (14 tests), `pnpm build`, `git diff --check` et contrôle d’intégrité du prototype réussis. Une nouvelle exécution de `db:generate` n’a généré aucune migration supplémentaire. pnpm a signalé des scripts esbuild ignorés ; la génération et le build ont réussi.
- **Recette PostgreSQL** : `docker compose config --quiet` et `docker compose up --build --wait` sur un projet isolé. `db:migrate` a créé le schéma sur un volume vide. `db:test` a validé sur PostgreSQL 17.9 deux migrations concurrentes sur une base temporaire vide, les contraintes d’unicité et de clés étrangères, l’isolation de deux utilisateurs et la protection des versions du musée. Après `docker compose restart db`, `db:migrate` a conservé le marqueur fictif et le journal comptait toujours une migration. Accueil et santé API directe/proxy HTTP 200. Le projet et son volume de recette ont été retirés. Voir la section « Tests PostgreSQL » du README pour les commandes.
- **Limites** : l’isolation est assurée par les requêtes du dépôt à partir d’un identifiant utilisateur fourni par l’appelant serveur. L’authentification, les routes et l’attribution des récompenses seront traitées par leurs tickets.
- **État** : `accepted` le 1er décembre 2026. L’utilisateur a confirmé le bon fonctionnement de la recette.

### SA-006 — 1er décembre 2026

- **Fichiers** : module `apps/api/src/auth/`, création de compte en CLI, routes API, schéma et migration `0001_local_auth`, tests PostgreSQL, configuration Compose, lockfile, README et [ADR-0003](adr/0003-auth-locale.md).
- **Décisions** : comptes provisionnés localement via l’entrée standard, mots de passe hachés avec scrypt, sessions opaques stockées par empreinte dans PostgreSQL. Échéance absolue de sept jours, révocation au logout, cookies HttpOnly/SameSite et Secure par défaut. Les POST vérifient l’origine et le login est limité par IP. Compose utilise HTTP sur la boucle locale.
- **Qualité** : `pnpm install --frozen-lockfile`, `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test` (14 tests), `pnpm build` et `db:generate` (aucun delta) réussis dans une copie propre. Dans le workspace, Prettier signale aussi le fichier non suivi `.vscode/extensions.json`, conservé tel quel. `git diff --check` et le contrôle d’intégrité du prototype passent.
- **Recette PostgreSQL** : `docker compose config --quiet`, `up --build --wait`, `db:migrate` et `db:test` réussis dans un projet isolé. Les deux tests d’intégration couvrent les migrations, les identifiants invalides et valides, le refus anonyme, l’isolation de deux sessions, l’expiration, la révocation, la protection CSRF et la projection publique du profil.
- **Recette HTTP** : création réelle d’un compte fictif avec `auth:create-account`, login et profil via le proxy Vite, redémarrage de l’API et de PostgreSQL, profil à nouveau accessible avec le même cookie, puis logout et rejet du cookie réutilisé. Le projet et le volume de recette ont été retirés. Voir « Compte local et session » dans le README.
- **Limites** : parcours API et CLI. Le compteur de tentatives est local au processus Fastify. Le mode sans PostgreSQL conserve uniquement la route de santé.
- **État** : `accepted` le 1er décembre 2026. L’utilisateur a validé le ticket.

### SA-007 — 1er décembre 2026

- **Fichiers** : moteur et tests dans `packages/domain/`, export du schéma d’ID dans `packages/content-schema/`, chargement du catalogue et routes sous `apps/api/src/progression/`, garde SA-006, dépôt utilisateur, tests PostgreSQL, Compose, lockfile et README.
- **Décisions** : charger le manifeste validé au démarrage quand `CATALOG_MODE` est configuré. Compose active explicitement la fixture. Les états sont calculés à partir des prérequis, de la progression et des médailles. Un démarrage déjà enregistré est conservé. Deux requêtes concurrentes partagent une seule ligne par utilisateur et par nœud. Les routes utilisent l’identité de session et le POST vérifie l’origine.
- **Vérifications** : `pnpm install --frozen-lockfile`, `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test` (19 tests, dont 5 moteur de progression) et `pnpm build` réussis dans une copie propre, sans le fichier local non suivi `.vscode/extensions.json`. Le catalogue a aussi été chargé depuis le code compilé. `git diff --check` et le contrôle d’intégrité du prototype passent.
- **Recette** : `docker compose config --quiet`, `up --build --wait`, `db:migrate` et `db:test` en environnement isolé ont réussi. Les trois tests PostgreSQL passent. Le parcours HTTP via Vite a confirmé 401 sans session, un premier nœud disponible, un second verrouillé avec 409 au démarrage, un premier démarrage répété avec le même état, puis la relecture après redémarrage de l’API. Le test d’intégration vérifie aussi l’isolation de deux comptes et le déblocage du boss avec une quête facultative non terminée. Le projet de recette et son volume ont été retirés. Voir « API de progression » dans le README.
- **Limites** : surface API uniquement. Les validations de médailles sont simulées dans les tests PostgreSQL et la carte relève de SA-008.
- **État** : `accepted` le 1er décembre 2026. L’utilisateur a validé le ticket.

### SA-008 — 1er décembre 2026

- **Fichiers** : `apps/web/src/campaign/`, navigation web et tests de composants, endpoint catalogue et test PostgreSQL, lockfile, README et captures `docs/recette/sa-008/`.
- **Décisions** : `GET /api/campaign` sert les métadonnées du catalogue chargé par le serveur. Les états personnels viennent de `GET /api/progress`. Les positions et connexions sont calculées à partir des entrées et prérequis. La vue liste est proposée par défaut sous 640 px. Les visiteurs peuvent consulter le catalogue et se connecter localement dans la campagne. Les nœuds verrouillés restent inspectables. Le démarrage passe par le POST authentifié de SA-007 avant la navigation vers `/lab/:id`.
- **Qualité** : `pnpm install --frozen-lockfile`, `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test` (22 tests dont 3 campagne) et `pnpm build` réussis dans une copie propre, sans le fichier local non suivi `.vscode/extensions.json`. `git diff --check` et contrôle d’intégrité du prototype réussis.
- **Recette** : `docker compose config --quiet`, `up --build --wait`, `db:migrate` et `db:test` en environnement isolé ont réussi (3 tests PostgreSQL). Dans Chromium à 1440×900 et 390×844, comparaison avec le prototype, vérification de la connexion, de la carte et de la liste au clavier, du prérequis affiché et du bouton désactivé pour B, de l’accès à l’atelier A et de l’état « En cours » après actualisation. Accès direct à l’atelier B refusé. Erreur réseau et réessai vérifiés. Axe-core n’a signalé aucune violation WCAG A/AA parmi les règles exécutées sur le détail monde aux deux tailles. Le projet de recette et son volume ont été retirés. Voir « Recette de la campagne » dans le README.
- **Captures** : [carte ordinateur](recette/sa-008/campagne-1440.png), [détail monde](recette/sa-008/monde-1440.png), [liste mobile](recette/sa-008/monde-390.png), [prérequis sur mobile](recette/sa-008/prerequis-390.png).
- **Limites** : la fixture ne comporte qu’un seul monde. L’URL d’atelier présente une entrée minimale pour tester la navigation. Son contenu relève de SA-009.
- **État** : `accepted` le 1er décembre 2026. L’utilisateur a validé le ticket.

### SA-009 — 1er décembre 2026

- **Fichiers** : atelier et tests sous `apps/web/`, contrat de blocs dans `packages/content-schema/`, type partagé dans `packages/domain/`, manifeste fictif `content/campaign.json`, projection catalogue et route protégée dans l’API, README et captures.
- **Décisions** : six onglets accessibles avec focus mobile et clavier, identifiant d’onglet dans `?tab=`, historique navigateur, objectifs hors des panneaux et révélation locale des indices. Les blocs fictifs ajoutés sont de type texte, question et observation. `GET /api/lab/:nodeId` applique la session et contrôle l’état du nœud. Les blocs et indices sont exclus de la réponse publique du catalogue.
- **Qualité** : `pnpm install --frozen-lockfile`, `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test` (26 tests dont 4 atelier) et `pnpm build` réussis dans une copie propre, sans le fichier local non suivi `.vscode/extensions.json`. `git diff --check` et contrôle d’intégrité du prototype réussis.
- **Recette** : `docker compose config --quiet`, `up --build --wait`, `db:migrate` et `db:test` en environnement isolé ont réussi (3 tests PostgreSQL). L’intégration vérifie l’accès 401 sans session, 409 pour un atelier verrouillé, 404 pour un nœud inconnu, la réponse d’un atelier accessible et l’absence de blocs dans le catalogue public.
- **Navigateur** : Chromium 1440×900 et 390×844, comparé au prototype Atelier. Connexion et parcours campagne → atelier, six onglets, focus et flèches, actualisation et historique, indices successifs, objectifs visibles, état vide, erreur et réessai, accès direct verrouillé vérifiés. Axe-core n’a signalé aucune violation parmi les règles WCAG A/AA exécutées aux deux tailles. Projet et volume de recette retirés. Voir « Recette de l’atelier » dans le README.
- **Captures** : [atelier ordinateur](recette/sa-009/atelier-1440.png), [objectifs sur mobile](recette/sa-009/atelier-390.png), [aperçu mobile](recette/sa-009/simulation-390.png).
- **Limites** : aperçu de simulation statique. Le carnet et l’onglet Mon code présentent l’état vide de la fixture. La révélation des indices se réinitialise au rechargement ; l’onglet se conserve dans l’URL.
- **État** : `accepted` le 1er décembre 2026. L’utilisateur a validé le ticket.

### SA-010 — 1er décembre 2026

- **Fichiers** : moteur pur et tests dans `packages/simulation-sdk/`, activation dans le contrat et le catalogue fictif, composant Canvas et tests de contrôles dans `apps/web/`, lockfile, README et captures.
- **Décisions** : tracé orbital technique en Canvas 2D et mesures textuelles du temps et des positions X/Y. La vue démarre en pause. Le rayon modifie la trajectoire, la fréquence modifie la cadence de rotation et la vitesse modifie le temps simulé écoulé par seconde réelle. Réinitialiser conserve les réglages, remet le temps et la phase à zéro et met en pause. Quitter l’onglet démonte le composant ; un document masqué suspend les frames sans rattrapage du temps.
- **Qualité** : `pnpm install --frozen-lockfile`, `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test` (30 tests dont 4 pour SA-010) et `pnpm build` réussis dans une copie propre, sans le fichier local non suivi `.vscode/extensions.json`. `git diff --check` et contrôle d’intégrité du prototype réussis.
- **Recette** : `docker compose config --quiet`, `up --build --wait`, `db:migrate` et `db:test` en environnement isolé ont réussi (3 tests PostgreSQL). Chromium 1440×900 et 390×844, comparé au prototype Atelier : pixels Canvas effectivement tracés, réglages clavier, lecture, pause, reprise, deux réinitialisations identiques, sortie/retour d’onglet et repli avec un contexte Canvas indisponible. Axe-core n’a signalé aucune violation parmi les règles WCAG A/AA exécutées aux deux tailles. Les tests de composants vérifient l’annulation de la dernière frame, le retrait de l’écoute de visibilité et la déconnexion de l’observateur. Projet Compose et volume de recette retirés.
- **Recette manuelle** : ouvrir l’Expérience fictive A, onglet Simulation. Voir « Recette de la démonstration Canvas » dans le README. Captures [ordinateur](recette/sa-010/canvas-1440.png) et [mobile](recette/sa-010/canvas-390.png).
- **Limites** : démo technique locale à la fixture. Les réglages s’effacent quand on quitte l’onglet. Le moteur pédagogique et WASM restent hors de ce ticket.
- **État** : `accepted` le 1er décembre 2026. L’utilisateur a validé le ticket.

### SA-011 — 1er décembre 2026

- **Fichiers** : endpoint Bronze et dépôt PostgreSQL, contrat de résultat dans `packages/domain/`, checklist d’atelier et boîte de récompense partagée, tests UI et PostgreSQL, manifeste fictif, README et captures.
- **Décisions** : la demande associe les cases à la version du catalogue. Le serveur vérifie la session, l’origine, la complétude et l’accès au nœud. La médaille, le statut terminé et l’événement de 100 XP sont enregistrés dans une transaction. Le verrou PostgreSQL par compte série les validations concurrentes. Les contraintes existantes empêchent les doublons de médaille et d’XP. Le total est calculé depuis le registre.
- **Vérifications** : `pnpm install --frozen-lockfile`, `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test` (32 tests dont 2 checklist) et `pnpm build` réussis dans une copie propre, sans le fichier local non suivi `.vscode/extensions.json`. `git diff --check` et contrôle d’intégrité du prototype réussis.
- **Recette PostgreSQL** : `docker compose config --quiet`, `up --build --wait`, `db:migrate` et `db:test` en environnement isolé ont réussi (4 tests). Le test Bronze confirme le refus d’une checklist incomplète ou dupliquée, d’un catalogue périmé, d’un nœud verrouillé et d’une mauvaise origine. Deux validations concurrentes ont renvoyé 100 et 0 XP. Une erreur d’écriture provoquée a laissé progression, médailles et registre intacts. Le second compte est resté isolé.
- **Navigateur** : Chromium 1440×900 et 390×844, comparé à la récompense du prototype. Bouton désactivé après une seule case, activation clavier, +100 XP, fermeture par Échap et bouton Continuer avec retour du focus, persistance après actualisation et déblocage de B vérifiés. Axe-core n’a signalé aucune violation parmi les règles WCAG A/AA exécutées sur la récompense. Captures [ordinateur](recette/sa-011/bronze-1440.png) et [mobile](recette/sa-011/bronze-390.png). Projet et volume de recette retirés.
- **Limites** : auto-validation guidée Bronze. Les cases en cours de saisie restent locales à la page. La recette manuelle du README utilise un compte neuf pour observer le premier gain.
- **État** : `accepted` le 1er décembre 2026. L’utilisateur a validé le ticket.

### SA-012 — 1er décembre 2026

- **Fichiers** : routes carnet et dépôt PostgreSQL, types partagés, page `/journal` et onglet Carnet de l’atelier, formulaire de session réutilisé, tests API et composants, lockfile, README et captures.
- **Décisions** : créer, lister, lire, modifier et supprimer les notes via le dépôt filtré par propriétaire. Les écritures vérifient la session et l’origine. Le lien à une expérience est facultatif et prérempli dans l’atelier. L’API conserve le Markdown comme texte. L’aperçu React filtre le HTML brut et les images et neutralise les URL non autorisées. Le brouillon reste en place si l’enregistrement échoue.
- **Vérifications** : `pnpm install --frozen-lockfile`, `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test` (35 tests dont 3 carnet) et `pnpm build` réussis dans une copie propre, sans le fichier local non suivi `.vscode/extensions.json`. `git diff --check` et contrôle d’intégrité du prototype réussis.
- **Recette PostgreSQL** : `docker compose config --quiet`, `up --build --wait`, `db:migrate` et `db:test` en environnement isolé ont réussi (5 tests). Le test carnet vérifie le CRUD, la relecture après logout/login, le filtrage par expérience, le refus des écritures sans origine autorisée et l’isolation lecture/modification/suppression entre deux comptes.
- **Navigateur** : Chromium 1440×900 et 390×844, comparé au carnet du prototype. Création d’une note liée dans l’atelier, aperçu Markdown sans balise HTML brute, sauvegarde et édition, relecture dans un nouveau contexte après connexion puis suppression. Axe-core n’a signalé aucune violation parmi les règles WCAG A/AA exécutées aux deux tailles. Captures [ordinateur](recette/sa-012/carnet-1440.png) et [mobile](recette/sa-012/carnet-390.png). Projet et volume de recette retirés.
- **Limites** : sauvegarde explicite. Le brouillon est local à l’éditeur. Voir « Recette du carnet » dans le README.
- **État** : `accepted` le 1er décembre 2026. L’utilisateur a validé le ticket.

### SA-013 — 1er décembre 2026

- **Fichiers** : API et dépôt du musée, migration Drizzle 0002, contrats partagés, galerie et détail dans le web, vignette PNG de démonstration, tests, README et captures.
- **Décisions** : la création est explicite et possible avant Bronze sur une expérience accessible. Les pièces restent privées. Le serveur choisit une miniature locale connue à partir du catalogue. L’interface affiche un visuel de secours en cas d’absence ou d’échec de chargement.
- **Qualité** : installation verrouillée, formatage, lint, typecheck, 37 tests Vitest, build et génération Drizzle sans delta réussis dans une copie propre, hors fichier local non suivi `.vscode/extensions.json`. `git diff --check` et contrôle d’intégrité du prototype réussis.
- **PostgreSQL** : `docker compose config --quiet`, `up --build --wait`, `db:migrate` et `db:test` réussis dans un projet isolé. Les 6 tests couvrent notamment le CRUD, la relecture après reconnexion, l’isolation entre propriétaires et le refus de la visibilité publique. Migration 0002 vérifiée sur l’ancien schéma avec conservation d’une pièce préexistante. Projet et volume de recette retirés.
- **Navigateur** : Chromium 1440×900 et 390×844, comparé au musée du prototype. Création via l’atelier, miniature, mise à jour, actualisation, accès tiers refusé, secours après blocage du PNG et suppression vérifiés. Axe-core n’a signalé aucune violation parmi les règles WCAG A/AA exécutées sur la galerie. Voir « Recette du musée » dans le README.
- **Captures** : [galerie ordinateur](recette/sa-013/galerie-1440.png), [détail ordinateur](recette/sa-013/detail-1440.png), [galerie mobile](recette/sa-013/galerie-390.png), [détail mobile](recette/sa-013/detail-390.png).
- **Limites** : miniature prédéfinie de la démo, sans capture utilisateur. Publication et versions avancées hors périmètre.
- **État** : `accepted` le 1er décembre 2026. L’utilisateur a validé le ticket.

### SA-014 — 1er décembre 2026

- **Fichiers** : route et agrégation du QG dans `apps/api/src/dashboard/`, contrat partagé dans `packages/domain/`, écran et styles dans `apps/web/src/dashboard/`, navigation, tests de composants, README et captures.
- **Décisions** : la synthèse authentifiée est lue dans une transaction cohérente et filtrée par compte. Le QG propose l’expérience commencée la plus récente, puis la première expérience disponible si aucune reprise n’est possible. Les XP proviennent du registre et la quête facultative affiche un état d’attente.
- **Critères** : premier lancement à 0 XP, reprise en deux clics depuis l’atelier via le QG, et synthèse serveur mise à jour après le Bronze vérifiés dans Chromium. Après validation, le QG affiche la dernière victoire, 100 XP, l’expérience B et la pièce récente. À 390 px, aucun débordement horizontal constaté.
- **Qualité** : `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm typecheck`, `pnpm test` (39 tests dont deux QG), `pnpm build` et `git diff --check` réussis. `pnpm format:check` réussi avec le fichier local non suivi `.vscode/extensions.json` exclu par un fichier d’ignorance temporaire. Prototype inchangé.
- **Comparaison** : structure et palette comparées au [QG du prototype](recette/sa-014/prototype-1440.png). Captures du [premier lancement](recette/sa-014/qg-premiere-visite.png), du [QG après Bronze](recette/sa-014/qg-apres-bronze.png) et de la [vue mobile](recette/sa-014/qg-mobile.png).
- **Recette manuelle** : démarrer Compose et appliquer les migrations, se connecter sur `/dashboard` avec un compte neuf, démarrer A et vérifier la reprise depuis le QG. Ajouter une note, obtenir le Bronze, ajouter une pièce au musée et revenir au QG pour vérifier les compteurs et la prochaine action.
- **Limite et état** : catalogue de démonstration et quête d’attente. `accepted` le 1er décembre 2026, après validation utilisateur.

### SA-015 — 1er décembre 2026

- **Fichiers** : `playwright.config.ts`, scénario dans `e2e/`, orchestration `scripts/e2e.sh`, dépendance et lockfile, workflow CI, règles d’exclusion des rapports et README.
- **Recette réelle** : `pnpm exec playwright install chromium` puis `pnpm test:e2e`. La recette a démarré trois conteneurs sains, appliqué les migrations et exécuté les 6 tests PostgreSQL avec succès. Le scénario Chromium est passé (1/1). Les deux nouveaux appels concurrents de Bronze ont chacun renvoyé 0 XP, avec un total de 100 XP. Le compte A a retrouvé sa note, sa pièce et ses XP après reconnexion. Le compte B est resté à 0 XP, sans accès à la note ni à la pièce. Compose a retiré le projet de recette et son volume.
- **Qualité** : mêmes vérifications racine que SA-014, exécutées sur la livraison commune. Rapport conservé localement dans `playwright-report/index.html`, accessible avec `pnpm exec playwright show-report`.
- **CI et limite** : le job navigateur installe Chromium, utilise la même recette sur une base neuve et publie le rapport. La première exécution hébergée reste à vérifier après le push de ce lot. La recette locale couvre Chromium et la campagne fictive.
- **État** : `accepted` le 1er décembre 2026, après validation utilisateur.

### Phase documentaire production et simulations — 1er décembre 2026

- Inventaire de l’implémentation au commit `e7d16ef`. Les huit tickets DEP sont documentés et en attente. Les contrats, ADR, graphe, feuille de route et critères de mise en ligne sont proposés à validation.
- SA-021, SA-022, SA-024, SA-026, SA-028, SA-029 et SA-032 précisent désormais les responsabilités fonctionnelles après DEP. SA-001 à SA-015 conservent leur validation.
- Vérification documentaire : cohérence des IDs, dépendances, ordre et liens relatifs des documents concernés, `git diff --check` et périmètre documentaire. Les tests applicatifs et recettes d’infrastructure ne font pas partie de cette intervention.
- Conditions ouvertes : inventaire serveur et disponibilités, identité Access et origine des simulations, sauvegarde externe et objectifs de reprise, politique de rétention, entrée webhook éventuelle et décision distincte pour tout partage public.

- **Validation** : le Product Owner a accepté le cadrage documentaire et les cinq ADR de la phase. Les huit tickets DEP restent `pending`.

### DEP-006 — 1er décembre 2026

- **Fichiers** : conventions dans `experiences/`, schéma Zod v1 dans `packages/content-schema/src/simulation.ts`, validateur et tests dans `tooling/simulation/`, template multifichier et asset imbriqué dans `templates/cpp-raylib/`. La démo technique est séparée du catalogue. Aucune modification React, du prototype ou des réalisations personnelles.
- **Contrat** : réutilisation des IDs du catalogue, manifeste strict et vérification des chemins, des liens, des doublons et de l’association des projets ready au catalogue de production. Les références aux dépendances partagées sont validées syntaxiquement ; leur résolution et la matrice relèvent de DEP-007.
- **Qualité** : `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm typecheck`, `pnpm test` (47 tests, dont 8 de validation des projets), `pnpm build`, `git diff --check` et les deux modes `pnpm simulation:validate` / `--demo` réussis. Formatage réussi avec une règle temporaire excluant le fichier local non suivi `.vscode/extensions.json`. `pnpm test:e2e` réussi avec 6 tests PostgreSQL et 1 scénario Chromium.
- **Builds et recette** : CMake 3.28.3 et GCC/G++ 13.3.0 sous Ubuntu 24.04 WSL, Raylib 5.5 épinglé par commit et Emscripten 3.1.74. Les presets native et web compilent. Fenêtre native 960×540 observée sous WSLg et ressource copiée contrôlée. Chromium a chargé le HTML, le WASM avec MIME `application/wasm` et le .data en HTTP dans une iframe sandboxée de recette. Le pixel du disque correspond à la couleur de la ressource empaquetée. [Capture Web](recette/dep-006/canvas-wasm.png).
- **Recette manuelle** : suivre le [README du template](../templates/cpp-raylib/README.md). Vérifier que la fenêtre puis le Canvas Web affichent le disque cyan et « Ressource chargee ». Vérifier le WASM et le .data en HTTP 200 dans le navigateur.
- **Limites et état** : recette sur WSL Ubuntu 24.04 et Chromium ; le catalogue officiel et la protection Access des bundles restent à valider dans leurs tickets respectifs. `accepted` le 1er décembre 2026 après confirmation du Product Owner que la recette a fonctionné.

### DEP-001 — 1er décembre 2026

- **Fichiers** : images de production, Compose, Nginx et initialisation du rôle PostgreSQL dans `infrastructure/production/`. Commandes d’administration compilées dans `apps/api/src/commands/`, contrôle de configuration et tests. Documentation de recette et de préparation du tunnel dans [PRODUCTION.md](deployment/PRODUCTION.md).
- **Choix** : Nginx publie uniquement un port de boucle locale. PostgreSQL et l’API gardent leurs ports sur les réseaux Compose. L’API s’exécute en utilisateur non privilégié et avec un rôle PostgreSQL sans privilèges d’administration. Les migrations tournent dans un service ponctuel. La readiness compare le journal SQL aux migrations embarquées. Le volume des simulations est indépendant et monté en lecture seule dans l’API. Les secrets passent par un fichier d’environnement ignoré par Git. Le mode fixture HTTP est limité à la recette sur `127.0.0.1`.
- **Recette production** : `docker compose config --quiet` puis `up --build --wait` réussis dans un projet isolé sur le port 58080, en parallèle du Compose de développement. DB, API et web sains, migration terminée avec code 0. Le chemin Nginx → API et le parcours Playwright avec deux comptes fictifs passent. Absence de ports publiés pour DB/API, utilisateur système 1000, rôle SQL non administrateur, inscription HTTP absente (404) et origine étrangère refusée (403) vérifiés.
- **Persistance** : la readiness a échoué lorsque le journal des migrations a été temporairement renommé, pendant que la liveness HTTP répondait. Après remise en place et recréation de la pile avec `up --force-recreate --wait`, la note, les 100 XP et un marqueur sur le volume simulations ont été retrouvés. L’écriture du marqueur depuis l’API et sa lecture via Nginx sont restées impossibles. Le projet et les volumes jetables de production ont été retirés.
- **Qualité** : installation verrouillée, lint, typecheck, 54 tests Vitest, build, `git diff --check` et vérification d’intégrité du prototype réussis. Formatage réussi avec le fichier local non suivi `.vscode/extensions.json` exclu par règle temporaire. Recette de développement `pnpm test:e2e` réussie (6 tests PostgreSQL et 1 scénario Chromium).
- **Limites et état** : `accepted` le 1er décembre 2026 après validation de la recette locale par le Product Owner. Le serveur personnel, la disponibilité réelle du port 18080 sur cet hôte, le catalogue officiel et Cloudflare ne sont pas vérifiés. Mise en ligne et activation du tunnel restent après sauvegarde, audit et autorisation. DEP-007 reste en attente.

### DEP-007 — 1er décembre 2026

- **Fichiers** : workflow `simulations.yml`, sélection indépendante du workflow plateforme, planificateur et commande de build dans `tooling/simulation/`, tests de différentiel et documentation [CI/CD](deployment/CI_CD.md).
- **Choix** : diff Git sur la plage complète du push ou depuis la base de fusion d’une PR. Les renommages comptent comme suppression et ajout. Base indisponible : rebuild conservateur. Un job par cible activée, avec sélection par dossier et dépendances partagées déclarées, matrice vide explicite, dispatch par ID ou `all`. Draft testable, archived ignoré. Les projets sont validés avant planification et les builds ont une permission GitHub de lecture, sans secret de publication ni identifiant checkout persistant. Le workflow conserve les archives temporaires et n’annule pas les autres jobs après un échec.
- **Recette** : quatre nouveaux tests Vitest, dont un dépôt Git temporaire avec plusieurs commits, renommage, suppression et comparaison PR. Compilation native et Web de la démo réussies via la commande utilisée dans le workflow. L’archive contient HTML, JavaScript, WASM v1 et .data avec l’asset imbriqué. Deux builds de recette lancés en parallèle ont donné un échec C++ intentionnel et un succès CTest sur l’autre projet. `plan.mjs --project demo-raylib` et `--project all` renvoient les deux cibles de la démo.
- **Qualité** : installation verrouillée, lint, typecheck, 58 tests Vitest, build, `actionlint` sur les deux workflows, `git diff --check` et `pnpm test:e2e` (6 tests PostgreSQL, 1 scénario Chromium) réussis. Formatage réussi avec le fichier local non suivi `.vscode/extensions.json` exclu par règle temporaire.
- **Recette manuelle** : exécuter les commandes du [guide CI/CD](deployment/CI_CD.md#recette-dep-007), comparer la matrice et la liste du bundle, puis effectuer le premier dispatch GitHub Actions après push.
- **Limites et état** : `accepted` après validation utilisateur. Builds vérifiés sous Ubuntu 24.04 WSL x86_64 et Emscripten 3.1.74. Exécution hébergée, cache et upload GitHub à confirmer après push. Publication durable réservée à DEP-008.

### DEP-008 — 1er décembre 2026

- **Fichiers** : job GHCR dans `.github/workflows/simulations.yml`, outillage OCI et tests dans `tooling/simulation/`, routes privées Fastify, configuration Nginx et Compose, [guide de publication](experiences/PUBLICATION.md).
- **Choix** : ORAS 1.3.0, paquets OCI privés par ID et SHA Git, installation sortante par digest approuvé. Vérification du manifeste, de la provenance déclarée, des chemins, des budgets et des sommes de contrôle. Stockage en lecture seule côté API, verrou d’installation, registre remplacé atomiquement et conservation intégrale des versions. Activation explicite après le premier install ; rollback par pointeur. L’origine d’assets n’expose pas l’API utilisateur et exige une URL de capacité liée à la version et limitée à dix minutes.
- **Recette réelle** : deux versions fictives publiées et récupérées via un layout OCI local. Rejeu concurrent du même digest réussi, provenance incompatible refusée, pointeur conservé après échec et staging interrompu nettoyé. Retour à l’ancien SHA et réactivation visibles. Pose et activation du bundle indépendantes du frontend. Projet Compose isolé sain et retiré après recette.
- **Navigateur** : scénario `tooling/simulation/smoke.mjs` réussi sur les deux versions, à travers Nginx sur deux origines locales distinctes. WASM avec MIME `application/wasm`, ressource .data et iframe sandboxée chargés. Accès au registre sans session refusé, jeton invalide refusé et API applicative absente de l’origine d’assets. Changement de version active vu sans redémarrage.
- **Qualité** : installation verrouillée, lint, typecheck, 58 tests Vitest, build, 3 tests Python, actionlint, `git diff --check` et recette de développement (6 tests PostgreSQL et 1 scénario Playwright) réussis. Formatage réussi avec le fichier local non suivi `.vscode/extensions.json` exclu par règle temporaire.
- **Recette manuelle** : suivre les commandes de [publication locale et recette navigateur](experiences/PUBLICATION.md#recette-sur-un-layout-oci-local). Confirmer deux entrées, conservation de latest sur erreur, retour historique et chargement de toutes les ressources.
- **Limites et état** : `accepted` après validation utilisateur. Le premier job hébergé avec une expérience ready approuvée, la visibilité GHCR, l’origine dédiée HTTPS et Cloudflare Access restent à vérifier. Le téléchargement est manuel jusqu’à DEP-002 ; la rétention automatique attend le suivi de références du musée. DEP-003 reste en attente.
- **Contre-recette locale** : à la demande du Product Owner, relancée sur un nouveau projet Compose (58280/58281). Deux publications et pulls OCI réussis, journal inchangé après rejet d’un SHA incompatible. Deux passages Chromium réussis avant et après retour à la première version, sans redémarrage. Les trois tests Python repassent. Le projet jetable et son volume PostgreSQL ont été retirés. GHCR et Access restent à vérifier.

### DEP-003 — 1er décembre 2026

- **Fichiers** : script opérateur `infrastructure/production/backup.py`, tests de l’archive et des références, et [runbook de sauvegarde et restauration](deployment/BACKUP_RESTORE.md).
- **Choix** : sauvegarde à froid avant migration, export PostgreSQL custom, inventaire et checksums du registre et de tous les bundles, validation des références musée. Verrou commun avec l’installateur OCI. Chiffrement GnuPG AES-256, copie vérifiée par déchiffrement avant rotation et phrase secrète séparée. Restauration transactionnelle PostgreSQL sur base vierge et pose atomique du stockage. La source et la destination sont des projets distincts.
- **Recette réelle** : progression Bronze, note et pièce privée créées avec Playwright sur la source. Une référence vers un bundle historique a été ajoutée comme fixture SQL, en attendant SA-024. Après restauration, le compte a retrouvé 100 XP, la note, la pièce et la même référence. Chromium a ouvert les deux versions dont l’historique. Restauration et démarrage en 16 secondes sur les données fictives, sans perte observée.
- **Échecs contrôlés** : sauvegarde refusée pendant que l’application tourne, archive corrompue refusée avant la restauration, sauvegarde refusée si une version manque sans faire tourner la copie précédente. Deux créations avec rétention à une copie ont conservé la dernière archive vérifiée. Les projets et volumes PostgreSQL de recette ont été retirés. La destination hors projet a été simulée par un répertoire local distinct.
- **Qualité** : installation verrouillée, lint, typecheck, 58 tests Vitest, build, 3 tests Python, 6 tests PostgreSQL et le scénario Playwright de développement réussis. Formatage réussi avec le fichier local non suivi `.vscode/extensions.json` exclu par règle temporaire. `git diff --check` réussi.
- **Limites et état** : `accepted` le 1er décembre 2026 après validation utilisateur. Destination externe réelle, cadence, RPO/RTO et durée de rétention à confirmer avant mise en service. L’automatisation pré-migration relève de DEP-002. DEP-005 reste en attente.

### Origines de production — 1er décembre 2026

- Le Product Owner valide `https://simulation-lab.nathanda95.fr` pour la plateforme (boucle locale `18080`) et `https://simulations.nathanda95.fr` pour les simulations (boucle locale `18081`). Vérification Cloudflare Access et disponibilité des ports sur le serveur à effectuer à la recette.

### DEP-005 — 1er décembre 2026

- **Préconditions** : DEP-001, DEP-007, DEP-008 et DEP-003 acceptés. Le Product Owner confirme que les ports 18080 et 18081 sont libres sur Ubuntu. Les origines HTTPS de plateforme et simulations sont consignées ci-dessus.
- **Fichiers** : template Cloudflare Tunnel et contrôles Nginx dans `infrastructure/production/`, sélecteur d’origine iframe et en-têtes CSP, renforcement des workflows avec actions épinglées au SHA et job GHCR réservé au dépôt officiel sur main, contrôle Chromium dans `tooling/simulation/smoke.mjs`, [matrice de recette](deployment/SECURITY.md).
- **Local** : pile Compose isolée saine. Ports Nginx en boucle locale, PostgreSQL et API sans port hôte, réseau DB interne, routes protégées sans session (401), absence d’inscription publique et d’API sur l’origine de bundles (404), CSP plateforme limitée à l’origine d’assets, deux versions ouvertes en iframe. Chromium confirme que l’iframe ne lit ni le DOM parent ni l’API ; accès aux bundles avec jeton invalide refusé. Test par sentinelle fictive réussi sur journaux et métadonnées des images. Le proxy transmet uniquement le cookie de session Academy à l’API et masque le JWT Access.
- **Cloudflare hors ligne** : `cloudflared` 2026.11.0 valide la configuration d’exemple et retrouve les deux origines locales ou le 404 par défaut. Aucun DNS, tunnel ni règle Access modifiés.
- **Qualité** : installation verrouillée, formatage avec exclusion du fichier local non suivi `.vscode/extensions.json`, lint, typecheck, 58 tests Vitest, build, 6 tests Python, actionlint, `nginx -t`, 6 tests PostgreSQL et 1 scénario Playwright de développement réussis. Parcours plateforme Playwright et contrôle d’iframe réussi aussi sur la pile de production locale. Prototype inchangé.
- **État** : `blocked` pour la preuve externe. Confirmer le fournisseur d’identité du propriétaire et la recette Access autorisée sur les deux origines, puis vérifier les droits et un pull GHCR réels. Le contrôle de configuration local ne démontre ni l’authentification Access effective ni l’ACL du registre. DEP-002 reste en attente.

- **Décision du 2 décembre 2026** : Cloudflare Access avec code à usage unique par e-mail. Seule l’adresse du propriétaire est autorisée pour la première recette. La recette Access réelle et la vérification GHCR restent à effectuer.

- **Préparation Access** : le propriétaire confirme que les deux applications Access sont prêtes. Le rattachement au tunnel et les tests réels autorisé/refusé restent à effectuer.
- **Tunnel existant** : le propriétaire a validé sur Ubuntu la copie `/etc/cloudflared/config.simulationlabs.yml` avec `ingress validate` (`OK`). Les règles résolvent la plateforme vers la boucle locale 18080 et les simulations vers 18081. La recette Access en conditions réelles reste à effectuer.
- **Recette externe sans session** : après confirmation par le propriétaire de la création des CNAME, les deux hôtes répondent en HTTPS et redirigent en 302 vers Cloudflare Access pour une requête sans session. Même résultat pour `/api/me` et un chemin de bundle de recette. L’ouverture après authentification et le refus d’une identité hors liste restent à consigner séparément.
- **Recette Access confirmée par le propriétaire** : le 2 décembre 2026, parcours autorisé et refus d’une identité hors liste testés sur les deux domaines. Le ticket reste bloqué sur la vérification réelle du registre GHCR (visibilité privée et accès serveur en lecture seule). La recette des pages témoins ne constitue pas un déploiement de la plateforme.
- **Recette GHCR** : le workflow isolé `recette/dep005-ghcr` (commit `5f5c075`, exécution `46776516326`) a publié un fichier fictif. Le test anonyme depuis Ubuntu a réussi à lire le manifeste, confirmé par HTTP 200 avec un jeton anonyme GHCR. Ce package ne valide pas la confidentialité. La visibilité dans GitHub doit être examinée avant une nouvelle publication et le pull privé avec `read:packages` reste à faire.
- **Recette GHCR réussie le 2 décembre 2026** : publication par le propriétaire d’un nouveau package OCI fictif sans rattachement initial au dépôt, `ghcr.io/nathanda95/simulationlabs-dep005-prive:recette`. Depuis Ubuntu, ORAS sans identifiant a reçu `unauthorized: authentication required`. Le propriétaire a ensuite confirmé le téléchargement avec un jeton `read:packages` et la lecture du fichier de recette. DEP-005 passe à `ready_for_review`. Le package public du premier essai reste distinct et ne contient qu’une donnée fictive.

- **Validation** : DEP-005 accepté par le Product Owner le 2 décembre 2026.

### DEP-002 — 2 décembre 2026

- **Fichiers** : jobs de publication plateforme et simulations, protections GHCR, script opérateur de récupération, tests Python, unités systemd et [runbook CI/CD](deployment/CI_CD.md).
- **Choix** : un descripteur OCI versionné par exécution réussie référence la paire API/Web par digest et l’empreinte des migrations. Les simulations gardent un flux indépendant avec état par projet. Le serveur lit les deux flux en sortie, sous verrous distincts. La plateforme sauvegarde une base existante avant migration, journalise le candidat et ne le promeut qu’après readiness. En cas d’échec, le retour arrière automatique est limité au cas où la migration n’a pas débuté ou lorsque les empreintes des migrations sont identiques.
- **Recette réelle locale** : instance Compose jetable, démarrage sain, sauvegarde chiffrée, image API volontairement non saine et retour à la paire précédente sans changer le schéma. L’échange GHCR de cette recette est remplacé par des images disponibles localement. Les tests Python couvrent validation strictement par digest, verrou concurrent, publication simulation retardée, journal de reprise, rollback compatible et refus de rollback avec un schéma différent. Le projet et son volume de recette ont été retirés.
- **Vérifications** : installation verrouillée, formatage avec exclusion du fichier local non suivi `.vscode/extensions.json`, lint, typecheck, 58 tests Vitest, build, 12 tests Python, actionlint, 6 tests PostgreSQL et 1 scénario Playwright réussis. Les deux unités vérifiées avec `systemd-analyze verify` sur Ubuntu sans les installer ni les activer. Le vérificateur a signalé un avertissement propre à une unité `node_exporter` existante. Prototype intact.
- **État** : `blocked` sur la recette de bout en bout réelle. Amorcer les quatre packages GHCR privés avec un marqueur fictif et accorder au dépôt le droit Actions Write, puis vérifier un premier workflow hébergé et sa récupération avec un jeton serveur `read:packages`. Le catalogue officiel, la destination de sauvegarde et l’autorisation explicite de mise en service réelle restent à fournir. Aucun push DEP-002, aucune installation des timers. DEP-004 reste en attente.
- **Amorçage GHCR confirmé** : les quatre marqueurs `bootstrap` ont été publiés. Le propriétaire a vérifié la visibilité Private et accordé au dépôt le rôle Actions Write sur les quatre packages. La vérification anonyme renvoie HTTP 401 sur les quatre. La première publication hébergée de DEP-002 reste à déclencher.
- **Première publication réelle** : le 2 décembre 2026, le commit 9490229 a passé les jobs qualité, navigateur et publication (exécution GitHub Actions 46788066592). La release OCI run-25 associe les images API et Web. Les trois packages refusent toujours l’accès anonyme (HTTP 401). Le téléchargement Ubuntu et l’essai du service restent à effectuer.
- **Recette réelle sur Ubuntu** : le 2 décembre 2026, le propriétaire a téléchargé la release privée `run-25` et ses deux images GHCR avec `read:packages`. Après récupération de l’image PostgreSQL publique manquante, démarrage de la paire par digest sur un projet Compose isolé sans rebuild. PostgreSQL, API et web sains, migrations terminées avec le code 0, état API `{"status":"ok"}` et réponse HTTP 200 au QG. La fixture est restée en boucle locale. Il reste à recetter l’enchaînement automatique en une seule exécution avec l’identité du service systemd, sans mise en ligne.
- **Recette systemd réelle confirmée** : un service transitoire sur Ubuntu a récupéré `run-25` et les deux images par digest avec `read:packages`. Après correction des modes du catalogue et du script PostgreSQL dans la copie de recette, les trois services étaient sains, migrations terminées, état `active` et API `{"status":"ok"}`. Exécution en 19,345 s et nettoyage réussi. La configuration Docker était temporaire et protégée, puis retirée par le script. DEP-002 passe à `ready_for_review`. Le flux simulations reste testé localement en attendant un projet ready et aucune exposition de la vraie plateforme ni timer permanent n’a été activé.

- **Validation** : DEP-002 accepté par le Product Owner le 2 décembre 2026. La mise en service suit DEP-004.

### DEP-004 — 2 décembre 2026

- **Fichiers** : diagnostic local, historique borné de déploiement, rotation Compose, unités systemd, tests Python et [runbook de supervision](deployment/MONITORING.md).
- **Recette réelle** : les quatre conteneurs de recette déclarent le pilote local, 10 Mio et trois segments. Diagnostic sans sentinelle confidentielle, état actif, grande occupation simulée et contrôle manqué détectés. Après redémarrage de PostgreSQL, API et web, la pile est revenue saine et `/api/health` a répondu. Unités validées avec `systemd-analyze verify` sur Ubuntu et échéance de cinq minutes confirmée. Avertissement de vérification propre à une unité Node Exporter existante. Aucun reboot de l’hôte partagé ni installation des unités.
- **Décision de mise en service** : première production avec le catalogue fictif, derrière Access. Dérogation avec `ALLOW_FIXTURE_ON_HTTPS=true` limitée à l’origine HTTPS approuvée. Recette sur pile isolée avec cette configuration : authentification de bonne origine, cookie `__Host-` Secure et HttpOnly, mauvais Origin refusé et mode fixture au QG confirmés. Aucun changement de routage Cloudflare.
- **Qualité** : installation verrouillée, formatage avec exclusion du fichier local non suivi `.vscode/extensions.json`, lint, typecheck, 59 tests Vitest, build, 15 tests Python, actionlint, 6 tests PostgreSQL, 1 scénario Playwright et `git diff --check` réussis. Prototype intact.
- **État** : `ready_for_review`. DEP-002 accepté et poussé dans `36a3aec`. DEP-004 et la configuration HTTPS du catalogue fictif restent locaux. Première mise en ligne à effectuer après revue et publication de la release, configuration de l’accès GHCR durable, de la destination externe de sauvegarde et des services sur Ubuntu.
- **Validation** : DEP-004 accepté par le Product Owner le 2 décembre 2026. Le répertoire d’installation retenu est `/home/tewenathan/simulationLabs`. Le propriétaire confirme disposer du jeton GHCR de lecture durable.
- **Publication et préparation** : DEP-004 poussé sur main dans `5a1b4c0`. La CI hébergée `46799172271` a publié `run-27`, et les trois packages de plateforme refusent toujours l’accès anonyme. Dépôt cloné sur Ubuntu dans `/home/tewenathan/simulationLabs/repository`. Écriture et fsync vérifiés sur le volume distinct `/mnt/donnees`, retenu pour les sauvegardes chiffrées. Le script de préparation a été vérifié syntaxiquement ; l’installation système, le compte propriétaire, le démarrage et les timers restent à faire.
- **Mise en service confirmée le 2 décembre 2026** : la release `run-27` sert le QG HTTPS derrière Access avec le catalogue fictif. Le propriétaire confirme la première sauvegarde chiffrée et l’activation des timers. Vérification SSH en lecture seule : API `{"status":"ok"}`, contrôle de supervision réussi et trois timers programmés (plateforme, simulations et supervision).

### SA-016 — 2 décembre 2026

- **Périmètre** : critères par palier et validation Bronze → Argent → Or dans l’atelier. L’ordre porte sur les paliers définis par l’expérience. Bronze déverrouille le parcours et Or marque la maîtrise. Les gains sont configurables dans `medalXp`, avec 100/50/30 XP par défaut selon le PDD.
- **Implémentation** : contrats dans `packages/content-schema` et `packages/domain`, validation et registre transactionnels dans `apps/api`, critères et états dans l’atelier React, données de recette dans `content/campaign.json`. Les clés Bronze historiques sont conservées et aucune migration SQL n’est requise. Les critères ajoutés sont fictifs.
- **Recette locale** : démarrer avec Docker Compose, appliquer `db:migrate` et utiliser un compte local neuf. Ouvrir l’expérience fictive A, vérifier qu’Argent et Or sont désactivés, valider Bronze et vérifier que B est disponible. Revenir à A, valider Argent puis Or, et recharger. Les trois médailles restent acquises et le cumul affiche 180 XP. `pnpm test:e2e` exécute aussi la vérification des doublons et de la reprise.
- **Vérifications** : `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test` (59 tests), `pnpm build`, `pnpm test:e2e` (6 tests PostgreSQL et 1 scénario Chromium), `git diff --check`. Le premier essai Chromium a rencontré un sélecteur ambigu ; le scénario complet a réussi avec un libellé exact. La capture `atelier-medailles.png` est disponible dans les résultats Playwright.
- **Validation** : SA-016 accepté par le Product Owner le 2 décembre 2026 après sa recette locale. Le compendium des médailles est ajouté au périmètre de SA-019.

### SA-017 — 2 décembre 2026

- **Périmètre** : validation manuelle des critères de synthèse du boss dans l’atelier. L’API vérifie les prérequis et la version du catalogue. La progression et le gain unique de 250 XP sont enregistrés dans une même transaction.
- **Implémentation** : route `POST /api/bosses/:nodeId/complete`, registre de récompenses existant, panneau de synthèse dans l’atelier et deuxième monde fictif dans `content/campaign.json`. Le moteur de progression existant ouvre le monde suivant à la complétion du boss. Aucune migration SQL.
- **Recette** : avec un compte neuf, vérifier que le boss et le deuxième monde sont verrouillés. Valider uniquement les Bronzes de A et B. Ouvrir le boss, cocher son critère de synthèse, soumettre et vérifier le gain de 250 XP. Recharger l’atelier et ouvrir le monde suivant depuis la campagne. Les critères de synthèse sont des données de recette fictives.
- **Vérifications** : formatage, lint, typecheck, 59 tests Vitest, build, 6 tests PostgreSQL et 1 scénario Chromium via `pnpm test:e2e`, ainsi que `git diff --check`. PostgreSQL vérifie le verrouillage, la checklist incomplète, le déblocage avec les seuls Bronzes, deux validations concurrentes avec gains 0/250 XP et l’isolation des comptes. Chromium vérifie aussi la reprise après rechargement et l’accès à l’atelier du monde suivant. Capture `boss-synthese.png` dans les résultats Playwright.
- **État** : `ready_for_review`, en attente de validation.
- **Validation** : SA-017 accepté par le Product Owner après recette locale le 2 décembre 2026.

### SA-018 — 2 décembre 2026

- **Périmètre** : liste `/quests`, branches facultatives existantes dans la campagne et validation des critères en atelier. Les prérequis sont contrôlés par l’API ; ignorer toutes les quêtes laisse le parcours obligatoire accessible.
- **Récompenses** : 40 XP par défaut, surcharge par quête via `xp` et plafond cumulé par compte via `questXpCap`. Le montant est calculé dans la transaction sous verrou du compte. Au plafond, la quête peut être terminée à 0 XP ; abaisser le plafond conserve les gains déjà inscrits. Le catalogue accepte l’absence de plafond explicite et l’absence de quêtes.
- **Fichiers** : catalogue et contrat Zod, progression Fastify et registre PostgreSQL existant, atelier, page Quêtes et lien QG. Aucune migration. La fixture propose deux quêtes et fixe le plafond à 60 XP.
- **Recette** : ouvrir `/quests` avec un compte neuf, vérifier les états verrouillés, puis valider le Bronze de A. Terminer les deux quêtes et vérifier respectivement +40 et +20 XP, puis leur état terminé après rechargement. Avec un autre compte, ignorer les quêtes et valider les Bronzes de A et B puis la synthèse du boss.
- **Vérifications** : formatage, lint, typecheck, 60 tests Vitest, build, 6 tests PostgreSQL et 1 scénario Chromium via `pnpm test:e2e`, ainsi que `git diff --check`. PostgreSQL vérifie le refus avant prérequis, le plafond partagé sous concurrence (0/20/40 XP), les doublons et la persistance. Chromium vérifie la liste, la validation en atelier et la reprise après rechargement. Capture `quets-secondaires.png` dans les résultats Playwright.
- **État** : `ready_for_review`, en attente de validation avant SA-019.
- **Validation** : SA-018 accepté par le Product Owner après recette locale.

### SA-019 — 2 décembre 2026

- **Périmètre** : salle privée des trophées accessible depuis le QG, avec les vues `/achievements`, `/skills` et `/medals`. Les médailles sont regroupées par monde et expérience et affichent leur date d’obtention ou les conditions restant à satisfaire, ainsi que les critères du palier.
- **Implémentation** : le contrat Zod du catalogue référence les événements de validation et, si nécessaire, une activité précise. Les succès et compétences sont calculés à partir de la première preuve du registre existant, ce qui inclut les validations historiques. `GET /api/trophies` est authentifié, privé, sans cache et utilise une transaction en lecture seule. La consultation n’attribue aucun XP. Aucune migration SQL. Les intitulés et règles de recette restent fictifs.
- **Recette** : ouvrir la salle des trophées avec un compte neuf, vérifier l’état vide des succès et les conditions du Bronze et de l’Argent. Après le Bronze de A, contrôler le premier succès et la date du Bronze. Après l’Argent de A, vérifier la compétence d’approfondissement. Recharger les vues et contrôler le total du QG. Comparer avec un second compte local neuf.
- **Vérifications** : formatage, lint, typecheck, 61 tests Vitest, build, 6 tests PostgreSQL et 1 scénario Chromium via `pnpm test:e2e`, ainsi que `git diff --check`. Les preuves dupliquées et hors périmètre, la date réelle des médailles, le refus anonyme, l’isolation des comptes et la stabilité du registre après consultation ont été vérifiés. Capture `salle-des-trophees.png` dans les résultats Playwright.
- **État** : `ready_for_review`, en attente de validation.
- **Validation** : SA-019 accepté par le Product Owner après recette locale.

### SA-020-A — 2 décembre 2026

- **Livraison** : contrat actuel et format éditorial proposé, guide de rédaction, capacités, plan de migration et gabarits fictifs dans `docs/content/`. Le ticket parent sépare désormais l’analyse (A), la rédaction par le Product Owner (B) et l’intégration (C).
- **Vérifications** : formatage, lint, typecheck, 61 tests Vitest, build, `pnpm simulation:validate --demo` et `git diff --check` réussis. Vérification avec le schéma réel : le catalogue documentaire est accepté en mode fixture, rejeté en production et ses fragments correspondent au document assemblé.
- **État** : SA-020-A prêt pour revue. SA-020 reste ouvert. La recette d’import de données et de migration appartient à SA-020-C après livraison du catalogue officiel. Aucun changement de code, de données ou de déploiement.

### SA-020-A2 — 2 décembre 2026

- **Livraison** : contrat éditorial Zod et schémas JSON d’aide à la rédaction, chargeur et contrôles d’accès Fastify, rendu Markdown scientifique dans l’atelier, fixture isolée, workflow éditorial OCI et installateur serveur avec retour arrière. Documentation et gabarits dans `docs/content/`.
- **Recette locale** : `EDITORIAL_RECETTE=1 CATALOG_PATH=/workspace/content/editorial-fixture/catalog.json EDITORIAL_ROOT=/workspace/content/editorial-fixture pnpm test:e2e editorial.e2e.ts`. Chromium vérifie sommaire, tableau, deux formules, image, coloration C++, copie, largeur de 390 px, états éditoriaux et protection des routes directes. Captures bureau et mobile dans `test-results/`. Le scénario historique `pnpm test:e2e campaign-loop.e2e.ts` réussit avec la fixture historique.
- **Qualité** : formatage, lint, typecheck, 64 tests Vitest, build, 6 tests PostgreSQL par recette Docker, 2 scénarios Chromium distincts, 14 tests Python de production, manifeste Raylib, assemblage/extraction/revalidation locale de l’archive et `git diff --check` réussis. L’installateur est vérifié localement avec un candidat simulé indisponible et rétablissement du pointeur précédent.
- **Limites** : GitHub Actions et GHCR hébergés, package privé, activation initiale et santé sur Ubuntu à vérifier au basculement autorisé. La récupération sortante est déclenchée par digest approuvé. Le lancement WASM dans l’atelier reste SA-026. Le catalogue et les données de production restent en place. SA-020-A2 en revue avant SA-020-B.

### SA-020-C — 2 décembre 2026

- **Recette** : [rapport détaillé](content/SA-020-C_RECETTE.md). Zod accepte le candidat 12/69/12. Chromium et PostgreSQL locaux valident le rendu du cours 01 et le verrouillage du parcours. Les 64 tests Vitest, formatage, lint, typecheck et build réussissent.
- **État** : bloqué pour publication. Le validateur officiel refuse `editorial/catalog.json#/experiments/0/workshop`, qui contient quatre indices. L’isolation de ce champ sur copie confirme le motif. Le déplacement à l’identique vers des métadonnées éditoriales reste à valider. Aucun contenu candidat, état de production ou historique utilisateur modifié.
- **Correction et nouvelle recette** : indices déplacés vers les métadonnées sur une copie privée et compatibilité v1 maintenue. Le validateur de release accepte le candidat. Chromium vérifie les quatre indices à l’identique, la recette PostgreSQL réussit et l’inventaire ainsi que l’aperçu de migration sont testés sur sauvegarde synthétique restaurée. Voir [résultats](content/SA-020-C_RECETTE.md#nouvelle-recette-après-correction). SA-020-C prêt pour revue, inventaire réel et basculement en attente.
- **Onglets éditoriaux** : suite au retour du Product Owner sur le site, Mission affiche le cahier des charges et les étapes, Défis affiche les défis facultatifs, et Cours affiche le cours principal. Recette Chromium sur le candidat officiel avec API et PostgreSQL isolés : 8, 5 et 1 documents respectivement, rendu KaTeX toujours visible. Formatage, lint, typecheck, 64 tests Vitest, build et `git diff --check` réussis. Correctif local avant validation et publication.

### Validation du jalon catalogue officiel — 2 décembre 2026

Le Product Owner confirme l’acceptation de SA-001 à SA-020 et DEP-001 à DEP-008. Le catalogue officiel 1.0.0 et l’Expérience 01 — Essaim de particules sont en ligne. Correctif des onglets Mission et Défis déployé dans `7d58b6d`. Les notes précédentes conservent le contexte de validation de chaque jalon.

### SA-021 — 2 décembre 2026

- **Périmètre** : connexion GitHub App facultative depuis Paramètres, réservée au monorepo officiel. Session locale requise, état OAuth à usage unique lié à la session, PKCE S256, contrôle du dépôt exact et d’une installation limitée à Metadata en lecture. L’association enregistre uniquement l’identité vérifiée. Le jeton utilisé par le serveur pour cette vérification est abandonné après le retour OAuth. Révocation locale distincte de l’autorisation côté GitHub.
- **Fichiers** : routes GitHub et Auth, migration Drizzle 0003, écran Paramètres accessible depuis le QG, configuration Compose facultative et recette dans le README. Les circuits CI/GHCR, catalogue, projets et bundles installés sont indépendants.
- **Vérifications** : formatage, lint, typecheck, 64 tests Vitest, build, 7 tests d’intégration PostgreSQL, `git diff --check`. Les mocks couvrent notamment origine, états absent/invalide/rejoué ou issu d’une autre session, accès à un autre dépôt, permissions d’écriture, erreur OAuth, absence du jeton dans le retour et révocation sans perte de progression, session locale ou accès au lancement d’une simulation. Le format de log Nginx en place exclut URL et en-têtes.
- **Recette** : parcours de campagne Chromium réussi sur PostgreSQL isolé, et accès à Paramètres depuis le QG avec GitHub non configuré. Capture `test-results/sa021-parametres.png`. La recette a utilisé des processus locaux car Docker WSL était indisponible. Le premier consentement chez GitHub nécessite la configuration réelle de l’application et reste à vérifier par le Product Owner. Voir les commandes et tests manuels dans le README.
- **État** : prêt pour revue, en attente de validation avant SA-022.

- **Recette production, 4 décembre 2026** : le Product Owner confirme le fonctionnement de GitHub. Suite à son retour, le lien Paramètres est désormais dans la navigation principale. Correctif vérifié dans Chromium à 1440 et 390 px, formatage, lint, typecheck, 64 tests Vitest et build réussis. En attente de validation du correctif.

### SA-022 — 4 décembre 2026

- **Périmètre** : association facultative dans Mon code, une preuve par compte et activité. Accepte un SHA complet ou l’URL exacte du commit du dépôt officiel. Le chemin facultatif suit `experiences/<worldId>/<id>`. Cette association déclarative reste stable si le dossier change ou disparaît. Un commit peut être choisi explicitement sur plusieurs activités et n’est jamais réparti selon les fichiers modifiés.
- **Implémentation** : migration Drizzle 0004, routes GitHub de preuve et écran Mon code. Le serveur lit uniquement le SHA via l’API publique du dépôt officiel et construit le lien canonique. Il n’inspecte ni ne télécharge les fichiers du commit, ne change aucun projet et n’attribue aucune progression ou XP. La révocation locale bloque l’ajout et la modification. Les liens déjà enregistrés restent lisibles et leur propriétaire peut les retirer.
- **Vérifications** : formatage, lint, typecheck, 64 tests Vitest, 8 tests PostgreSQL, build et `git diff --check` réussis. L’intégration couvre URL, chemin, requêtes intercomptes, révocation, réseau et absence d’attribution automatique. Chromium, API et PostgreSQL isolés : commit officiel enregistré avec chemin, rechargé avec le même SHA, relu après révocation puis retiré. Capture `test-results/sa022-preuve.png`.
- **Recette** : migrer la base locale, connecter GitHub, ouvrir Mon code sur une expérience et coller un SHA complet du dépôt officiel. Enregistrer, modifier avec un autre SHA, puis vérifier que le QG ne crédite aucun XP et qu’aucune preuve n’apparaît sur une autre expérience. Déconnecter GitHub, revenir à l’atelier et vérifier que le lien reste visible.
- **État** : prêt pour revue, en attente de validation avant SA-023.

### Ajustements de recette — 4 décembre 2026

Le Product Owner confirme SA-022 en production et choisit le site comme point unique de recette manuelle pour la suite. Les contrôles automatisés continuent en environnement isolé.

- **Paramètres** : réinitialisation de l’avancement avec action rouge, écran intermédiaire et saisie de `RESET`. L’API exige la session locale, l’origine attendue et la confirmation. L’opération efface l’avancement et ses récompenses du seul compte connecté, en transaction. Les données privées et les preuves GitHub sont conservées.
- **Navigation** : Quêtes est visible dans la navigation principale. Le catalogue UI est accessible depuis Paramètres et propose un retour vers la carte de campagne.
- **Vérifications** : formatage, lint, typecheck, 64 tests Vitest, 8 tests PostgreSQL, build et `git diff --check`. Chromium vérifie la double confirmation, l’annulation sans appel API et les liens de navigation. PostgreSQL confirme l’isolation des comptes et la conservation du carnet, du musée et des preuves.
- **Trophées et récupération plateforme** : entrée Trophées dans la navigation principale, vérifiée sous Chromium à 1 440 et 390 px. Complément systemd préparé pour une interrogation GHCR toutes les 30 secondes côté plateforme après le passage précédent. Activation Ubuntu à effectuer lors de la mise en service du correctif. Formatage, lint, typecheck, 64 tests Vitest, build et `git diff --check` réussis.

### SA-023 — 4 décembre 2026

Le Product Owner confirme le correctif Trophées et le réglage de déploiement.

- **Périmètre** : recherche par titre et texte Markdown, insensible à la casse et aux accents, en carnet et atelier. Le filtrage dans l’interface conserve le brouillon. Une note associée à une expérience encore au catalogue donne accès à son atelier. Les anciens identifiants restent lisibles.
- **Export** : `GET /api/notes/export?format=markdown|json` télécharge toutes les notes enregistrées du compte courant, indépendamment de la recherche. UTF-8, en-têtes privé et sans cache. La liste est limitée aux champs métier de la note. Aucune migration.
- **Fichiers** : routes Notes Fastify, recherche commune dans Domain, carnet React et feuille de style, recette Vitest et PostgreSQL.
- **Vérifications** : formatage, lint, typecheck, 65 tests Vitest, 8 tests PostgreSQL, build et `git diff --check`. Chromium avec API et PostgreSQL isolés confirme les deux téléchargements contenant accents, symbole et emoji, le filtre et le retour à l’atelier. Capture `test-results/sa023-carnet.png`. L’intégration vérifie le refus anonyme et l’isolation des exports et de la recherche entre comptes.
- **Recette production** : créer deux notes, en relier une à une expérience, filtrer avec une recherche sans accent et ouvrir l’atelier associé. Télécharger Markdown et JSON pendant le filtrage et vérifier que les deux notes enregistrées y figurent.
- **État** : prêt pour revue, en attente de validation de la recette en production avant SA-024.

Le Product Owner autorise le push de chaque lot terminé et vérifié pour la recette sur le site. Attendre sa validation avant de commencer le ticket suivant.

- **Validation SA-023** : recette en production confirmée par le Product Owner le 4 décembre 2026. Version déployée `6e563ee`.

### Décisions de périmètre — 4 décembre 2026

- **SA-032** : le Product Owner choisit un lien public par pièce sur une page dédiée, avec publication explicite, version immuable et retrait. Les données privées restent protégées. Décision consignée dans le ticket. Statut `pending`.
- **SA-028** : le Product Owner valide la synchronisation GitHub à la demande, par requêtes sortantes. Les webhooks sont reportés. Ticket, backlog et dépendances alignés. Statut `pending`.
- **Précision SA-032** : chaque propriétaire peut partager une version choisie de sa pièce. Le lien accorde une consultation isolée sur une page dédiée et les paramètres restent propres à chaque lecteur éphémère. Aucun accès à la plateforme ou droit d’écriture ne découle du lien.
- **SA-026** : architecture du lecteur validée. Démo éditoriale épinglée et build personnel Web mis à jour après installation, chacun dans sa sélection de l’onglet Simulation. Conservation du dernier build installé en cas d’échec. La validation architecturale est acquise, le ticket reste `pending` dans le backlog.
- **Adresse SA-032** : le Product Owner valide `simulation-lab.nathanda95.fr/s/…` et l’exception Cloudflare Access limitée au partage. Validité de sept jours par défaut, révocation immédiate, titre, miniature et lecteur seulement. Configuration à réaliser avec la recette SA-032.

### SA-024 — Musée privé versionné

- Migration `0005_museum_history` : conserve les miniatures et références existantes, initialise l’historique et ajoute un instantané à chaque modification. Les références ID/SHA/digest utilisent le contrat déjà contrôlé par la sauvegarde. La promotion du dernier build conserve les versions historiques. Aucune purge automatique n’est activée.
- Vérifications : `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test` (66), `pnpm build`, `E2E_WEB_PORT=15173 E2E_API_PORT=15001 pnpm test:e2e` (8 intégrations PostgreSQL et 1 scénario Chromium réussi, 1 scénario éditorial ignoré par sa configuration). Le port Chromium par défaut était réservé par Windows. Le test PostgreSQL vérifie le SHA lancé après changement de latest.
- Recette en production : au Musée, créer une pièce avec deux tags, puis modifier son titre. Sélectionner la version 1 et vérifier son titre et ses tags. Revenir à la galerie et vérifier que recherche et filtre se combinent. Si un build est installé, l’attacher à la pièce et vérifier que l’ancien build reste jouable après une promotion. Une pièce sans build conserve sa miniature.

### SA-025 — Reprise au QG

- Le QG propose la dernière expérience commencée et jouable, affiche sa date de début et donne accès au choix d’une autre mission. Les expériences annoncées sont exclues des suggestions. Une erreur de démarrage laisse un bouton de réessai. Aucune durée d’absence ne modifie les acquis.
- Vérifications : formatage, lint, typecheck, 67 tests Vitest dont horloge avancée et panne simulée, build, 8 intégrations PostgreSQL et 1 scénario Chromium réussi via `E2E_WEB_PORT=15173 E2E_API_PORT=15001 pnpm test:e2e` (1 scénario éditorial ignoré par sa configuration).
- Recette en production : démarrer une expérience, retourner au QG, vérifier la date, cliquer sur Reprendre et vérifier le retour à l’atelier. Vérifier la navigation Choisir une autre mission. Simuler une panne réseau dans les outils du navigateur, puis rétablir le réseau et choisir Réessayer. Les compteurs et médailles doivent rester identiques.

### SA-026 — Lecteur Web dans l’atelier

- Le lecteur isolé est partagé avec le musée. La démo suit un SHA éditorial explicite, la simulation personnelle suit le dernier build du projet associé au compte via le fichier serveur documenté. Les preuves GitHub ne pilotent aucune sélection. Un autre compte peut uniquement lire le build de démo explicitement épinglé lorsqu’un projet est associé à un propriétaire.
- Vérifications : formatage, lint, typecheck, 67 tests Vitest, build, 8 intégrations PostgreSQL et 2 scénarios Chromium réussis via `E2E_WEB_PORT=15174 E2E_API_PORT=15002 pnpm test:e2e` (1 scénario éditorial ignoré par sa configuration). La recette du lecteur utilise un module WASM minimal fictif et deux SHA de test. Vérifiés : changement de latest, isolation du DOM, fermeture, relance, reprise après 503, Canvas et accès au carnet.
- Recette en production : dans Simulation, basculer entre Démo du cours et Ma simulation. Sans build, vérifier l’état vide et le carnet. Avec un projet personnel installé et associé, lancer, fermer et repromouvoir une version, puis relancer pour voir le nouveau SHA. La démo reste sur son SHA. Le registre de production était vide lors de la vérification serveur. Le lancement Raylib avec les deux sessions Access reste à tester dès qu’un bundle est installé. L’iframe ne dispose d’aucun bridge pour confirmer l’initialisation interne du bundle.

### SA-027 — Accessibilité et petits écrans

- La navigation basse tient sur plusieurs lignes et réserve la place nécessaire aux contrôles. La carte défilante est nommée et accessible au clavier. Un lien permet d’atteindre le détail du nœud sélectionné. La liste reste la vue initiale sur mobile. Le sélecteur du lecteur dispose d’une cible de 44 px.
- Vérifications : formatage, lint, typecheck, 67 tests Vitest, build, 8 intégrations PostgreSQL et 3 scénarios Chromium réussis (1 scénario éditorial ignoré par sa configuration). Le test à 390 px utilise Tab, Entrée, Espace et les flèches jusqu’au Canvas, puis vérifie la largeur à 320 px et les transitions en mouvement réduit. Axe-core 4.11.1 n’a signalé aucune violation WCAG A/AA sur les états parcourus. Contrastes des paires vérifiées : texte/surface 16,22:1, texte secondaire/panneau 6,07:1, cyan/surface 10,50:1, violet/surface 6,53:1. L’audit porte sur les écrans et états testés.
- Recette : en production, émuler 390×844, atteindre le contenu avec Tab, passer entre Carte et Liste, sélectionner une activité, suivre le lien vers son détail et ouvrir l’atelier. Utiliser les flèches sur les onglets et le curseur Canvas si disponible. Vérifier la lisibilité à 320 px et l’accès à tous les onglets de navigation. Capture locale `test-results/**/atelier-390.png`.

### SA-028 — Synchronisation GitHub à la demande

- Le bouton de l’onglet Mon code vérifie le SHA enregistré dans le dépôt officiel. La migration `0006_github_proof_sync` conserve le résultat confirmé ou introuvable. Une répétition du même résultat ne réécrit pas la ligne. Les échecs réseau et la déconnexion conservent le SHA et son état précédent. Seule la route privée sortante est utilisée.
- Vérifications : formatage, lint, typecheck, 67 tests Vitest, build, 8 intégrations PostgreSQL et 3 scénarios Chromium réussis (1 scénario éditorial ignoré par sa configuration). PostgreSQL couvre requêtes intercomptes, origine, répétition, 404 GitHub, panne, déconnexion et absence d’XP. Depuis l’extérieur, `/api/me` répondait 302 vers la protection Access.
- Recette en production : avec GitHub connecté et une preuve existante dans Mon code, cliquer deux fois sur Synchroniser avec GitHub. Vérifier la confirmation, le même SHA et le même total d’XP. Déconnecter GitHub depuis Paramètres, puis rouvrir Mon code. La preuve reste consultable et le bouton de synchronisation disparaît.

### SA-029 — Historique des builds

- L’atelier lit les versions installées depuis le registre et les tentatives par projet depuis les huit derniers runs du workflow Simulations. La route est limitée au projet personnel explicitement associé au compte. Le succès de compilation et l’installation sont affichés séparément. Le dernier build Web fonctionnel reste lançable pendant une panne GitHub ou un échec.
- Vérifications : formatage, lint, typecheck, 67 tests Vitest, build, 8 intégrations PostgreSQL et 3 scénarios Chromium réussis (1 scénario éditorial ignoré par sa configuration). Les fixtures couvrent projet étranger, requête non authentifiée, tentative native en cours, build Web échoué, dernier build installé et indisponibilité GitHub. Le serveur lit GitHub sans secret et met en cache les réponses pendant deux minutes.
- Recette en production : après association et installation d’un projet, ouvrir Simulation → Ma simulation → Historique des builds. Vérifier le SHA et le digest du dernier build installé. Après une tentative en échec, actualiser la liste et vérifier que le dernier build fonctionnel reste lançable. Le registre de production doit contenir au moins une version pour la recette complète.

### SA-030 — Aperçu éditorial et migrations d’identifiants

- L’aperçu opérateur valide le candidat avec le runtime, présente le plan et peut afficher les documents d’une expérience. La promotion refuse un candidat qui retire un ID encore référencé. Les renommages explicites du même type s’appliquent en transaction sous verrou après contrôle des collisions. Ils conservent les montants XP, les textes et les liens historiques.
- Vérifications : formatage, lint, typecheck, 67 tests Vitest, build, 14 tests Python de production, 9 intégrations PostgreSQL et 3 scénarios Chromium réussis (1 scénario éditorial ignoré par sa configuration). La recette couvre l’aperçu en lecture seule, l’échec avant activation, le retour au pointeur précédent, la collision SQL et le renommage réussi.
- Recette : utiliser `deploy-content.py --preview` sur un candidat autorisé ou `catalog-plan.js --candidate /var/lib/simulation-labs/content/active` en lecture seule dans la pile active. Vérifier la liste de leçons et l’absence de changement sur le site. Aucun nouveau candidat ni aucun renommage réel n’a été appliqué. La procédure de restauration coordonnée est dans [CATALOG_MIGRATION](content/CATALOG_MIGRATION.md).

### SA-031 — Comparaison de versions du musée

- Chaque instantané peut conserver jusqu’à 16 paramètres ou mesures saisis avec une valeur et une unité. La comparaison présente deux aperçus et les métadonnées, calcule les écarts entre données du même type et indique les unités incompatibles, les projets différents ou les données absentes. Aucune conversion automatique ni télémétrie du lecteur n’est utilisée.
- Vérifications : formatage, lint, typecheck, 68 tests Vitest, build, 9 intégrations PostgreSQL et 3 scénarios Chromium réussis (1 scénario éditorial ignoré par sa configuration). Les tests couvrent valeurs anciennes conservées, droits d’accès, noms répétés, écart numérique et unités incompatibles.
- Recette en production : éditer une pièce et ajouter un paramètre Rayon, 12 m. Enregistrer, modifier cette valeur à 15 m et enregistrer à nouveau. Dans Comparer des versions, choisir les deux versions correspondantes et vérifier +3 m. Créer une version avec une autre unité, puis vérifier le message d’incompatibilité sans modification des instantanés.

### SA-032 — Liens de partage temporaires

- Une version privée peut être partagée explicitement par son propriétaire. Les identifiants sont aléatoires et conservés sous forme d’empreintes. Le titre et la miniature sont issus de l’instantané. Le lecteur opaque reçoit uniquement les fichiers indexés de cet artefact, sans stockage persistant. La page et ses ressources vérifient l’expiration et la révocation à chaque requête.
- Vérifications : formatage, lint, typecheck, 68 tests Vitest, build, 9 intégrations PostgreSQL et 3 scénarios Chromium réussis (1 scénario éditorial ignoré par sa configuration). La recette WASM vérifie deux visiteurs indépendants, stockage inaccessible, réinitialisation au rechargement, refus de navigation, validation propriétaire et invalidation des ressources. La configuration Nginx passe `nginx -t`.
- Activation publique bloquée : le test distant renvoie 302 vers Access. Une copie éphémère du YAML serveur a passé `cloudflared tunnel ingress validate` et les trois correspondances de chemin attendues. La configuration active nécessite les exceptions Access et un redémarrage avec les droits administrateur. Procédure et recette dans [PUBLIC_SHARES](deployment/PUBLIC_SHARES.md).
- Contrôle séparé de SA-030 en production : aperçu en lecture seule du catalogue officiel `1.0.0`, 69 expériences, 0 blocage, aucune migration appliquée.

### Publication personnelle par tag

- Un tag `sim/<id>/vX.Y.Z` sur un commit de `main` sélectionne le projet personnel Web ready. Le plan compare ses identifiants au catalogue officiel lu dans GHCR par digest. La publication peut initialiser un marqueur OCI et vérifie la confidentialité du paquet avant d’y envoyer le bundle.
- L’association automatique est limitée au compte Academy configuré via `SIMULATION_PROJECT_OWNER_ID`. Le projet suit l’ID canonique de l’expérience. Le lecteur conserve le build fictif temporaire tant que le premier vrai build n’est pas installé.
- Recette locale avec le catalogue actif en lecture seule et un projet technique temporaire : `sim/exp-001/v0.1.0` sélectionne uniquement les cibles d’Expérience 01. Un ID inconnu ou un catalogue absent bloque la publication. La recette GHCR nécessite le premier vrai tag personnel et les droits de lecture du package éditorial par GitHub Actions. Aucun projet personnel n’a été modifié.


- Premier tag fictif `sim/exp-001/v0.1.0` : plan de publication bloqué par le digest éditorial introuvable dans GHCR. La CI valide désormais l’identité des projets contre une projection versionnée du catalogue 1.0.0 actif, sans exporter les documents du cours. Le test de reprise utilise `sim/exp-001/v0.1.1`.


- Le tag `v0.1.1` a validé le catalogue et compilé les deux cibles. Le contrôle a refusé la publication du bundle après constat d’un marqueur de paquet accessible anonymement. Les nouvelles publications regroupent les bundles dans le package privé de releases existant, avec des tags séparés des manifestes de promotion. L’installateur accepte les anciennes références par projet. Reprise avec `sim/exp-001/v0.1.2`.

- **Validation du Product Owner, 4 décembre 2026** : SA-024 à SA-031 sont acceptés. Le tag `sim/exp-001/v0.1.2` a été compilé, publié dans le registre privé partagé, installé automatiquement et lancé dans l’atelier par le Product Owner. SA-032 reste à recetter séparément en accès anonyme.

### Validation SA-032 — 4 décembre 2026

Le Product Owner confirme la recette en production. Le lien s’ouvre en navigation privée et lit le build sélectionné. Les réglages restent propres à chaque lecteur, la version est épinglée, la plateforme privée demande une connexion et le lien révoqué devient indisponible. Les chemins de partage sont activés dans une application Cloudflare Access dédiée et dans le fichier actif `/etc/cloudflared/config.yml`. La miniature du musée reste un défaut connu que le Product Owner reporte.

### Correctif des miniatures du musée

Les pièces sans miniature enregistrée affichent une illustration orbitale générique dans la galerie, le détail et le partage public. Le correctif s’applique aux pièces existantes sans migration ni capture automatique du lecteur. Formatage, lint, typecheck, 70 tests Vitest, build et recette locale avec 9 intégrations PostgreSQL et 3 parcours Chromium réussis.

### Capture automatique des miniatures du musée

À l’enregistrement d’une pièce associée à un build, le navigateur lance ce build dans un lecteur privé temporaire et capture une image PNG. Le PNG est attaché à l’instantané, utilisé dans la galerie, le détail, le QG et le partage public. Le lecteur de capture autorise uniquement une réponse de l’origine et de la fenêtre attendues. La taille et les dimensions sont bornées et les anciennes versions restent intactes. Sans image exploitable, l’illustration de secours reste disponible.

Recette locale : formatage, lint, typecheck, 70 tests Vitest, build, 9 tests PostgreSQL et 3 parcours Chromium, dont capture et partage sur une fixture. Une compilation Raylib/WebAssembly réelle a aussi produit un PNG valide via l’iframe de capture. Recette en production : enregistrer une nouvelle version d’une pièce liée à Horloge prismatique, comparer la miniature aux versions précédentes et vérifier qu’un ancien lien conserve son aperçu.

### Catalogue officiel 1.1.0 — Monde 01 complet

- Statut de la recette : `ready_for_review`. Le candidat corrigé est préparé hors du dépôt public. L’archive d’origine et le catalogue actif en production sont conservés.
- Comparaison avec le catalogue actif 1.0.0 : aucun identifiant de catalogue ajouté, retiré ou renommé. Prérequis, mondes, quêtes, succès, compétences et barèmes XP inchangés. Changements attendus : critères des expériences 02 à 06 et objectifs du boss-01. Tous les fichiers du cours 01, dont ses métadonnées et ses indices déjà en ligne, sont repris à l’identique.
- L’archive brute échoue dans `loadEditorial` : `experiences/exp-003/metadata.json` réutilise `champ` dans `steps[3].id` et `optionalChallenges[1].id`. La copie de recette utilise `defi-champ` pour le défi. Le contrôle final de release interdit aussi `experiments[].workshop` dans `catalog.json`. La copie déplace les indices 02 à 06, sans réécriture, dans `metadata.json#hints` et reprend les indices du cours 01 actif.
- Vérifications : `check-editorial.ts <candidat> production` (69 expériences), `pnpm simulation:validate --catalog <candidat>/catalog.json`, `pnpm simulation:validate --demo`, 10 tests Zod ciblés, `pnpm lint`, `pnpm typecheck`, `pnpm test` et `pnpm build` réussis.
- Recette Chromium sur Compose isolé : 6 cours publiables, 63 annoncés, 18 PNG décodés, 100 rendus KaTeX sans erreur, blocs C++, tableaux présents, encadrés, cahiers des charges, 41 étapes, 26 défis et quatre indices par cours. Six Bronze ouvrent le boss-01 puis sa validation ouvre le monde 02. L’API refuse toujours l’atelier et le démarrage d’exp-007. Argent et Or sont manuels et un nouvel envoi de l’Or ne crédite aucun XP.
- Conservation vérifiée sur un compte jetable avant et après le passage de 1.0.0 à 1.1.0 sur la même base : progression d’exp-001, médaille et XP identiques, exp-002 accessible. Aucun compte de production utilisé pour la recette.
- Validation du Product Owner attendue sur les corrections techniques et les choix pédagogiques du rapport de remise, dont les seuils des expériences 03 à 06, la synthèse Sandbox et les conditions d’usage des illustrations. Après accord, utiliser le canal éditorial privé, l’aperçu puis la promotion par digest.

### Cadrage V1.1 — Beyond the Stars — 5 décembre 2026

- **Fichiers**. Création des tickets VIS-001 à VIS-004, de `visual/VISUAL_DIRECTION.md` et de `visual/CODEX_START_VIS.md`. Mise à jour du backlog, de la roadmap, des dépendances et du tableau ci-dessus.
- **Constats**. Lecture des sources campagne, progression, paramètres, récompenses, workflows et du manifeste officiel 1.0.0 disponible localement. Les liens de la carte dérivent des prérequis réels. Le candidat éditorial 1.1.0 conserve son suivi indépendant.
- **Vérifications**. `git diff --check` et contrôle local des liens des nouveaux documents, des quatre statuts et du périmètre des fichiers. Aucun build, test applicatif ni recette en service exécutés pour ce cadrage.
- **Suite**. Les quatre tickets sont `pending`. Les fiches, l’arbitrage du moteur, son ADR et les premiers assets relèvent de VIS-001 après demande explicite.

### VIS-001 — 5 décembre 2026

- **Fichiers**. Intégration dans `apps/web/src/campaign/`, 36 WebP sous `apps/web/public/visual/planets/`, générateur `tooling/visual/planets.mjs`, deux cas `e2e/planets.e2e.ts`, atlas artistique et documentation visuelle, ADR-0009, captures de recette. Mise à jour de l’architecture, du design system et de la recette globale.
- **Décision**. Projection sphérique 3D procédurale précalculée, statique sur carte et liste, atlas Canvas 2D différé pour une seule fiche visible. Portrait statique en mouvement réduit, sur petit écran ou en cas d’échec. La comparaison des moteurs GPU est qualitative. Catalogue officiel 1.0.0 consulté localement.
- **Commandes et résultats**. `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test` (70 Vitest), `pnpm build`, `pnpm simulation:validate --demo`, `pnpm simulation:validate --catalog <copie-locale-1.0.0>` et `git diff --check` réussis. Le port E2E par défaut a été refusé par Windows. `E2E_WEB_PORT=44073 E2E_API_PORT=44001 pnpm test:e2e` a réussi (9 intégrations PostgreSQL et 5 Chromium, dont lecteur WASM isolé). Le parcours éditorial exclu par défaut a ensuite réussi seul avec `EDITORIAL_RECETTE=1`, `CATALOG_PATH=/workspace/content/editorial-fixture/catalog.json` et `EDITORIAL_ROOT=/workspace/content/editorial-fixture`.
- **Recette et limites**. Les 12 fiches directes ont été ouvertes sur fixture navigateur, avec contrôle du clavier, du repli, des états, du mouvement réduit, de la pause hors écran et après masquage. [Planche et captures](recette/vis-001/README.md). [Mesures](visual/PERFORMANCE.md) sur WSL avec mobile émulé. Qualité artistique à valider par le Product Owner. Aucun push ni déploiement.

### VIS-001 — Retour de recette en production, 5 décembre 2026

Le Product Owner confirme la base technique et la différenciation des mondes. Il demande une itération sur l’échelle, les textures, le relief, les atmosphères, la lumière et les silhouettes.

### VIS-001 — Itération artistique, 5 décembre 2026

- **Fichiers**. Générateur et calcul des matières sous `tooling/visual/`, dimensions et présentation dans `apps/web/src/campaign/planet.*`, 36 WebP régénérés, deux E2E actualisés, documentation et captures de recette.
- **Rendu**. Planètes agrandies, maîtres de 1200 px, portraits filtrés, diffusion et éclairage retravaillés, faces nocturnes lisibles, anneaux striés, satellites ombrés, nuages, silhouettes facettées et relief directionnel. La fiche animée utilise un atlas de 48 images de 240 px à 12 images/s. Le fond commun des douze portraits HD est réservé à la recette. Les règles et connexions de la campagne sont inchangées.
- **Vérifications**. `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test` (70 Vitest), `pnpm build`, `git diff --check` et recette Chromium des douze fiches. `E2E_WEB_PORT=44073 E2E_API_PORT=44001 pnpm test:e2e` a validé 9 intégrations PostgreSQL et 5 parcours Chromium, dont les replis planétaires et le lecteur WASM isolé. Le parcours éditorial dédié est exclu de cette exécution par sa configuration habituelle.
- **Recette**. [Douze portraits HD, planche et intégration](recette/vis-001/README.md). [Mesures](visual/PERFORMANCE.md) sur WSL et vue mobile émulée. Afficher la campagne, comparer les mondes, ouvrir une fiche et vérifier le rendu fixe en mouvement réduit. Validation artistique du Product Owner attendue en production.

### VIS-001 — Deuxième retour de recette

Le Product Owner demande une nouvelle itération. Il valide la différenciation minimale et demande une silhouette, une matière et un signe distinctif plus forts par monde.

### VIS-001 — Portraits illustrés après le deuxième retour de recette

- **Livraison**. Douze illustrations originales préparées avec ImageGen intégré, maîtres de revue et miniatures, portraits ordinateur et mobile, planche neutre et intégration dans la campagne. Les prompts, le pivot de rendu et les limites sont documentés dans `docs/visual/` et l’ADR-0009.
- **Rendu**. Portraits composés autour d’un motif par monde, animation CSS de faible amplitude en détail, pause hors écran ou lorsque l’onglet est masqué, et portrait fixe sur mobile ou avec mouvement réduit. L’atlas de rotation et son Canvas sont retirés. Une erreur de chargement laisse le repli statique.
- **Vérifications**. `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test` (70 Vitest), `pnpm build`, `git diff --check`. `E2E_WEB_PORT=44073 E2E_API_PORT=44001 pnpm test:e2e` a validé 9 intégrations PostgreSQL et 5 parcours Chromium, dont les replis planétaires et le lecteur WASM. La recette éditoriale reste hors du parcours E2E par défaut.
- **Recette**. [Comparaison des douze maîtres et intégration ordinateur/mobile](recette/vis-001/README.md), vérification des douze fiches sur le catalogue officiel 1.0.0 et progression fictive. [Mesures](visual/PERFORMANCE.md) sur WSL et mobile émulé. Attente du verdict artistique du Product Owner.

### VIS-002 — Carte galactique, 5 décembre 2026

- **Pré-requis**. VIS-001 accepté après retour explicite du Product Owner et revue de la recette technique. Le prototype et les douze portraits approuvés restent à l’identique.
- **Fichiers**. Carte, caméra, préférences, voyages et volet des médailles dans `apps/web/src/campaign/`. Fond original dans `apps/web/public/visual/galaxy/`. Recette du déblocage serveur intégrée au parcours accessibilité de `e2e/`. Documentation et captures dans `docs/`.
- **Décisions**. Carte 2D à couches avec zoom et panoramique natifs, liens directs, liste par défaut sur mobile et panneau de destination. Les courbes dérivent des prérequis officiels. Les voyages durent 2,4 s, ou 4,5 s en première découverte, et prennent fin immédiatement sur passage ou annulation. Le journal de présentation est propre au navigateur, au compte et à la version de catalogue. Aucune modification du moteur métier.
- **Vérifications**. `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test` (70 Vitest), `pnpm build`, `git diff --check`. `E2E_WEB_PORT=44073 E2E_API_PORT=44001 pnpm test:e2e` réussi, avec 9 intégrations PostgreSQL et 5 parcours Chromium. Le parcours accessibilité utilise un boss fictif validé par l’API avant de vérifier l’annonce, le passage, le retour, le rejeu et l’annulation. Le parcours éditorial dédié est exclu de la configuration E2E standard.
- **Recette**. [Carte complète, zoom, vues orbitales, séquence et captures mobiles](recette/vis-002/README.md). [Mesures](visual/PERFORMANCE.md) sur WSL et mobile émulé. Pas de mode plein écran dédié. En l’absence d’un état verrouillé observé sur ce navigateur, la carte affiche l’état courant sans reconstituer de découverte passée. Validation artistique attendue.

### VIS-002 — Clic sur les destinations et verrouillage

Le clic normal ou Entrée sur un monde accessible déclenche le voyage, y compris la première découverte. Le mouvement réduit et la préférence Cinématiques désactivée conservent l’accès immédiat. Les mondes verrouillés restent inspectables sur la carte et la liste. Une URL directe affiche les prérequis, sans charger l’orbite ni ses activités. Une session non vérifiée ne donne pas accès à l’orbite.

`pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test` (70 Vitest), `pnpm build`, `git diff --check` et `E2E_WEB_PORT=44073 E2E_API_PORT=44001 pnpm test:e2e` réussis. La recette vérifie carte, liste, URL directe, déblocage serveur, voyage au clic et au clavier, passage, annulation et mouvement réduit. Attente du verdict du Product Owner.

### VIS-002-G — Système planétaire du monde 01, 6 décembre 2026

Pilote prêt pour revue. Six installations originales autour du portrait approuvé, caméra partagée, liste, arcs issus du catalogue et marqueurs génériques pour le boss et les quêtes. Les tickets VIS-002, VIS-003 et VIS-004 précisent la répartition. La généralisation VIS-002-H aux onze autres mondes attend l’accord artistique du Product Owner.

Formatage, lint, typecheck, 70 tests Vitest, build et `git diff --check` réussis. `E2E_WEB_PORT=44073 E2E_API_PORT=44001 pnpm test:e2e` réussi avec 9 intégrations PostgreSQL et 5 parcours Chromium. La recette visuelle Chromium vérifie six illustrations, cinq arcs principaux, douze arcs secondaires, navigation, ouverture bloquée pour une activité verrouillée et affichage à 320 et 390 px. [Captures, protocole local et mesures](recette/vis-002-systeme01/README.md).

### VIS-002-G — Validation du pilote, 8 décembre 2026

Le Product Owner valide le prototype du monde 01. Cette validation clôt la revue du pilote et lève le prérequis artistique de VIS-002-H, qui couvre les onze autres mondes. Mise à jour documentaire uniquement.

### VIS-002-H — Onze systèmes supplémentaires, 8 décembre 2026

Les douze mondes officiels utilisent la carte orbitale avec caméra et liste. Les 63 nouveaux profils SVG sont associés à leurs IDs officiels. Les six illustrations du pilote restent la référence raster. Les boss et les quêtes gardent les marqueurs d’intégration de leurs tickets respectifs.

Formatage, lint, typecheck, 70 tests Vitest, build et deux parcours Playwright ciblés réussis. La recette Chromium avec le catalogue officiel 1.0.0 et des états fictifs vérifie les 12 systèmes, les 69 expériences, les 63 nouveaux profils et toutes les connexions internes. Le script E2E complet en local est indisponible faute de Docker dans WSL. [Captures et procédure de recette](recette/vis-002-systemes/README.md).

### VIS-002 — Validation du 8 décembre 2026

Le Product Owner valide VIS-002, qui couvre l’exploration galactique, les voyages et les douze systèmes orbitaux. Validation consignée dans le suivi.

### VIS-003 et VIS-004 — Recette locale du 8 décembre 2026

Les deux tickets ont été développés en parallèle à la demande du Product Owner, après acceptation de VIS-001 et VIS-002.

- VIS-003 associe les douze boss officiels à leurs illustrations et briefings dans la campagne et l’atelier. L’API expose la nouveauté des confirmations et les jalons réels, y compris à 0 XP. Le dialogue de récompense réutilise le parcours de découverte galactique. Les préférences sonores locales et la synthèse Web Audio restent facultatives. La [recette VIS-003](recette/vis-003/README.md) réunit les captures, la démonstration et les mesures. Les seuils de niveau XP ne sont pas définis dans la progression actuelle. Le motif sonore est prévu, sans déclencheur de niveau inventé.
- VIS-004 associe les 17 quêtes officielles à des objets originaux et affiche leurs états dans la carte, le repli HTML, l’inspecteur et l’index. La révélation est liée à la vue courante. Le catalogue ne fournit pas de difficulté pour ces quêtes. La [recette VIS-004](recette/vis-004/README.md) couvre la densité du monde 01, la navigation et la représentation des états sur mobile.
- Les changements touchent la présentation de la campagne, des ateliers et des réglages, le contrat de réponse et les confirmations de progression. Ils conservent les règles pédagogiques, prérequis, barèmes et données du catalogue. Aucune migration.

Vérifications locales réussies avec `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test` (73 tests) et `pnpm build`. La recette Docker de `pnpm test:e2e` exécute aussi les neuf tests d’intégration PostgreSQL, dont la concurrence, les jalons de boss et la première validation de quête à 0 XP.

La suite Playwright a passé sept parcours, dont le refus d’accès direct à une quête verrouillée, le déblocage après le boss sans terminer de quête, le retour vers la quête sélectionnée après validation, le mouvement réduit, les réglages audio et le refus autoplay. Le test éditorial demande sa fixture dédiée et reste ignoré par la configuration standard. La première passe avait relevé un sélecteur de test trop restrictif sur l’état terminé de la quête. La suite repasse avec une assertion sur son marqueur sélectionné.

### VIS-003 et VIS-004 — Validation du 9 décembre 2026

Le Product Owner valide les deux tickets après publication de la release `run-71` (`6faee1a`).

### V1.2 Showcase — Cadrage du 9 décembre 2026

Le Product Owner valide la séparation entre l’Académie privée et `showcase.nathanda95.fr`. Le cadrage ajoute cinq tickets `pending`, la [vision](showcase/SHOWCASE_VISION.md) et le [guide de reprise](showcase/CODEX_START_SHOW.md). Le port 18081 est déjà affecté à l’origine privée des simulations. Le Product Owner confirme que le port 18082 est libre sur Ubuntu et valide son affectation à Showcase sur `127.0.0.1:18082`. La validation VIS est consignée ci-dessus. Chaque ticket SHOW attend une demande explicite de démarrage. Contrôles de cette intervention limités au diff, aux statuts et aux liens documentaires.

### SHOW-001 — Recette locale du 9 décembre 2026

- `apps/showcase` contient la landing React/Vite autonome et son build statique. Elle importe deux variantes d’un portrait VIS, le fond galactique et les tokens Singularity. Les deux captures produit WebP viennent de la recette VIS-002 en données fictives. Le lockfile enregistre le nouveau workspace.
- La vitrine distingue les 69 expériences prévues, le premier cours mis en ligne au jalon 1.0.0 et les six cours recettés en décembre. L’auteur est présenté sous son identifiant GitHub public. La section de démonstration annonce son état de préparation.
- `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test` (73 tests) et `pnpm build` réussis. Chromium a vérifié l’artefact statique à 1440, 390 et 320 px, les ancres, le focus, le mouvement réduit, les portraits responsives et l’absence de requête privée. Les couleurs de texte contrôlées sur leurs fonds de référence dépassent 4,5:1.
- Ouvrir `http://127.0.0.1:4188/` avec `pnpm --filter @simulation-academy/showcase preview` après compilation. Les captures, la provenance et le parcours manuel sont dans la [recette SHOW-001](recette/show-001/README.md).
- `pnpm test:e2e` a réussi sur une pile isolée avec 9 tests PostgreSQL et 7 parcours Playwright. Le test éditorial reste réservé à sa fixture dédiée. Le Product Owner valide SHOW-001 le 9 décembre 2026.

### SHOW-002 — Recette locale du 9 décembre 2026

- SHOW-001 est accepté et poussé sur `main` dans `3403796`. SHOW-002 ajoute l’entrée statique `/demo/` et son parcours fictif. La carte réutilise la caméra VIS et les portraits. L’atelier réutilise le calcul orbital du SDK et les médailles du design system. Le cours de démonstration et les états de progression restent propres à Showcase. Aucune modification du code de l’Académie.
- Le Product Owner autorise la balise orbitale originale 1.0.0. Le build contient un seul WASM de 49 octets, chargé à la demande. Le digest, la liste des imports et l’export du binaire ont été vérifiés. La [recette SHOW-002](recette/show-002/README.md) contient la provenance, les captures et la vidéo.
- `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test` (73 tests) et `pnpm build` réussis. Chromium a vérifié le parcours complet, les accès directs, le clavier, le tactile à 390 px, le mouvement réduit, les erreurs WASM, la persistance et la réinitialisation. Contrôle du build et des requêtes effectué sur l’aperçu local. Le build final ne contient aucun autre WASM ni appel vers les origines privées ciblées par le contrôle.
- Ouvrir `http://127.0.0.1:4188/demo/` depuis l’aperçu du build. Le Product Owner valide SHOW-002 le 9 décembre 2026.

### SHOW-003 — Recette locale du 9 décembre 2026

- La nouvelle entrée statique `/etude-de-cas/` présente l’origine du projet, le monorepo, les frontières d’exécution et de données, la compilation des simulations, les trois chaînes de livraison et les décisions d’ingénierie. Les perspectives sont distinguées des réalisations. La vitrine conserve l’accès à la démo.
- `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test` (73 tests) et `pnpm build` réussis. Chromium a vérifié la page, les six listes sémantiques, le clavier et la navigation à 1440, 390 et 320 px. Les sept liens vers les sources publiques ont été vérifiés au commit épinglé.
- La [recette SHOW-003](recette/show-003/README.md) recense les sources, les captures et le parcours de validation. Ouvrir `http://127.0.0.1:4188/etude-de-cas/`. Le Product Owner valide SHOW-003 le 9 décembre 2026.

### SHOW-004 — Recette isolée du 9 décembre 2026

- SHOW-003 est accepté et poussé sur `main` dans `eb019b6`. Le nouveau service Showcase et l’opérateur de promotion sont dans `infrastructure/showcase/`. Le canal GitHub Actions publie une image versionnée indépendante et fournit son digest. Les filtres distinguent les modifications exclusives et partagées. Le [runbook](deployment/SHOWCASE.md) réserve la boucle locale 18082 en production.
- Image statique vérifiée par manifeste, CSP recettée avec KaTeX et WASM, routes privées en 404, conteneur non privilégié et fixture HTTP inaccessible sur un autre bridge. La recette au registre Docker local a validé deux promotions, le rejet d’une image non saine, la restauration automatique et le retour explicite par digest.
- `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test` (85 tests), `pnpm build`, build Docker, actionlint, smoke HTTP, Chromium et `git diff --check` réussis. Une première tentative a établi qu’un bridge Docker interne empêchait la liaison locale dans l’environnement de recette. Le bridge dédié sans masquerading a permis la liaison et préservé la séparation vérifiée. Le build externalise les polices pour respecter la CSP.
- Les [preuves et captures](recette/show-004/README.md) sont locales. Le nouveau canal GHCR et sa lecture depuis Ubuntu restent à vérifier après la première publication autorisée. Le Product Owner valide SHOW-004 le 9 décembre 2026.

### SHOW-005 — Recette locale du 9 décembre 2026

- SHOW-004 est accepté et poussé sur `main` dans `73a1fb2`. Le workflow Showcase a publié l’image avec succès. Le workflow Simulations a tenté de planifier un projet versionné sans manifeste après une modification du filtre partagé. Le filtre ignore désormais ses propres changements isolés pour la planification, tout en conservant la validation des changements de l’outillage de build. La plage du push SHOW-004 reproduit maintenant une matrice vide en local.
- Vitrine, étude de cas et démo sont disponibles en FR et EN. Le sélecteur conserve l’ancre ou l’étape courante et les deux langues partagent la progression fictive locale. Les métadonnées sont statiques. Le sitemap énumère quatre pages indexables et les deux entrées de démo portent `noindex,follow`. La carte de partage utilise les assets VIS et un texte alternatif localisé.
- `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test` (86 tests), `pnpm build`, build Docker et smoke HTTP réussis. Vérifications Chromium à 320, 390 et 1440 px, clavier, mouvement réduit, contraste du sélecteur, HTML sans JavaScript, parcours bilingue sous CSP et mesures locales avec gzip. La [recette SHOW-005](recette/show-005/README.md) réunit les captures, la carte de lien et les données de mesure.
- Aperçu Docker à `http://127.0.0.1:18084/`. L’indexabilité réelle et le rendu par LinkedIn seront contrôlés après la mise en ligne autorisée. Le Product Owner valide SHOW-005 le 9 décembre 2026.

### SHOW-006 — Optimisation de la landing

Le Product Owner a confirmé l’ouverture de Showcase. La recette de production a vérifié les pages FR et EN, le WASM, le sitemap et le maintien de Cloudflare Access sur les origines privées.

Le hero affiche les liens démo et source. La navigation comprend la démo, la section Auteur présente Nathan Daligault et les perspectives reflètent la mise en ligne. Le cursus conserve les 69 expériences prévues et indique la publication progressive des cours. Le hero renvoie vers le dépôt GitHub. La carte Auteur reprend la référence du Product Owner et renvoie vers le profil GitHub public demandé.

`pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test` (86 tests), `pnpm build`, build Docker, smoke HTTP et `git diff --check` réussis. Chromium a couvert FR et EN à 1440, 390 et 320 px, liens, clavier, focus, mouvement réduit et absence d’appel privé. La [recette SHOW-006](recette/show-006/README.md) contient les captures et la procédure. L’aperçu final est à `http://127.0.0.1:4188/`. SHOW-007 et SHOW-008 restent en attente.

Après retour sur la section Auteur, la carte FR/EN et ses six contributions ont été recettées à 1440, 390 et 320 px. Les captures Auteur ont été renouvelées. Le lint Showcase, le typecheck et le build ciblés repassent.

### SHOW-007 — Recette de la démo immersive

SHOW-006 est accepté et poussé sur `main` dans `8dedfa6`. Le workflow Showcase a publié l’image du ticket. SHOW-007 reste local.

Showcase affiche les douze portraits et partage la cinématique de voyage avec l’Académie. La démo FR/EN propose un système complet, un accès direct à une simulation indépendante de champ d’ondes, une récompense fictive et un musée comparant deux configurations. Les autres activités servent à montrer les états et les prérequis. Le module et ses ressources sont contrôlés par le manifeste d’image.

Formatage, lint, contrôle des types, build, 86 tests Vitest, 9 tests PostgreSQL et 7 parcours Playwright réussis. Le smoke HTTP, le build Docker et la recette Chromium Showcase ont vérifié l’accès direct, les routes verrouillées, la simulation, la progression locale et les erreurs. Le test éditorial Playwright conserve sa fixture dédiée. Voir la [recette SHOW-007](recette/show-007/README.md) pour les captures, la vidéo, le digest et les mesures. Aperçu local sur `http://127.0.0.1:4188/demo/`.

### SHOW-008 — Refonte de l’étude de cas

SHOW-007 est accepté et poussé sur `main` dans `d786cf4`. Les workflows Showcase, CI et Simulations sont réussis. L’étude de cas reste locale.

La page FR/EN présente les frontières du monorepo, la compilation native et WebAssembly, les quatre chaînes de livraison et quatre décisions détaillées. Les flux sont structurés en HTML, les ancres et le sélecteur de langue restent en place, et les onze références publiques ont été vérifiées au commit épinglé.

Formatage, lint, typecheck, 86 tests Vitest, build, build Docker, smoke HTTP et `git diff --check` réussis. Chromium a couvert les deux langues à 1440, 390 et 320 px, le clavier, les diagrammes et le retour vers la démo. Voir les [captures et la recette](recette/show-008/README.md). L’aperçu est à `http://127.0.0.1:4188/etude-de-cas/`. Le Product Owner valide SHOW-008 le 10 décembre 2026.
