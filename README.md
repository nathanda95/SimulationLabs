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

## Développement avec Docker Compose

Démarrer Docker et utiliser Docker Compose v2. Pour lancer les commandes depuis WSL avec Docker Desktop, activer l’intégration pour la distribution WSL. Arrêter les serveurs lancés via `pnpm dev` s’ils occupent les mêmes ports.

```bash
cp -n .env.example .env
```

Renseigner `POSTGRES_PASSWORD` dans le fichier `.env`, ignoré par Git. Utiliser une valeur réservée à cette instance locale.

```bash
docker compose config --quiet
docker compose up --build --wait
docker compose ps
```

| Service    | Adresse                                         |
| ---------- | ----------------------------------------------- |
| Web        | `http://127.0.0.1:5173/` (`WEB_PORT`)           |
| API        | `http://127.0.0.1:3001/api/health` (`API_PORT`) |
| PostgreSQL | `db:5432` sur le réseau Compose                 |

Les ports web et API sont publiés sur la boucle locale. Compose attend que PostgreSQL accepte une requête SQL avant de démarrer l’API, puis que l’API réponde avant de démarrer le web. Vite transmet `/api` à `http://api:3001` sur le réseau Compose. Les sources sont intégrées dans les images. Relancer `docker compose up --build --wait` après une modification, ou utiliser `pnpm dev` pour travailler avec le rechargement local.

```bash
curl -i http://127.0.0.1:3001/api/health
curl -i http://127.0.0.1:5173/api/health
docker compose exec api pnpm --filter @simulation-academy/api db:migrate
```

Les deux requêtes doivent renvoyer HTTP 200 et `{"status":"ok"}`. La commande `db:migrate` applique les migrations Drizzle en utilisant la connexion PostgreSQL configurée dans Compose. Elle peut être relancée sur le même volume.

### Recette de persistance

Sur l’instance de développement, la commande suivante ajoute un marqueur de recette temporaire dans PostgreSQL. Après redémarrage, attendre que `docker compose ps` indique `healthy` pour les trois services, puis lire le marqueur et supprimer la table créée pour la recette.

```bash
docker compose exec db psql -U simulation_academy -d simulation_academy -v ON_ERROR_STOP=1 -c "CREATE TABLE sa002_recette (marqueur text); INSERT INTO sa002_recette VALUES ('SA-002');"
docker compose restart
docker compose up --wait
docker compose ps
docker compose exec db psql -U simulation_academy -d simulation_academy -v ON_ERROR_STOP=1 -c "TABLE sa002_recette; DROP TABLE sa002_recette;"
```

`docker compose down` arrête et retire les conteneurs. Le volume nommé `postgres-data` conserve les données. Garder le même mot de passe dans `.env` pour les démarrages suivants. PostgreSQL utilise cette valeur pour initialiser un volume vide.

## Tests PostgreSQL

Sur une instance de développement, construire les images après une modification du schéma, puis lancer la migration et le test d’intégration.

```bash
docker compose up --build --wait
docker compose exec api pnpm --filter @simulation-academy/api db:migrate
docker compose exec api pnpm --filter @simulation-academy/api db:test
docker compose restart db
docker compose up --wait
docker compose exec api pnpm --filter @simulation-academy/api db:migrate
```

Le test crée une base temporaire, exécute deux migrations concurrentes sur cette base vide, vérifie les contraintes PostgreSQL et l’isolation des données de deux utilisateurs fictifs, puis supprime la base de test. Le compte utilisé pour cette recette doit disposer du droit de créer une base. Pour vérifier manuellement la conservation de données sur le volume après redémarrage, utiliser aussi la recette SQL ci-dessus.

En dehors de Compose, les commandes prennent les variables PostgreSQL usuelles `PGHOST`, `PGPORT`, `PGDATABASE`, `PGUSER` et, si nécessaire, `PGPASSWORD`. Pour générer une migration après un changement de schéma, utiliser `pnpm --filter @simulation-academy/api db:generate` et versionner le SQL et les métadonnées générées.

## Compte local et session

Après `docker compose up --build --wait` et `db:migrate`, créer un compte dans un terminal Bash. Saisir un mot de passe d’au moins 12 caractères lorsque le terminal le demande.

```bash
read -rsp 'Mot de passe du compte local : ' sa_password; printf '\n'
printf '%s' "$sa_password" | docker compose exec -T api pnpm --filter @simulation-academy/api auth:create-account chercheur@example.invalid "Chercheur local"
unset sa_password
```

Utiliser le port web pour les trois routes. `POST /api/login` prend un objet JSON avec `email` et `password` et répond 204 avec le cookie. `GET /api/me` répond 401 sans cookie et 200 avec un cookie valide. `POST /api/logout` répond 204 et invalide ce cookie côté serveur. Les deux POST exigent l’en-tête `Origin` du web, par exemple `http://127.0.0.1:5173`. La recette automatisée se lance avec `docker compose exec api pnpm --filter @simulation-academy/api db:test`.

En dehors de Compose, les routes d’authentification sont activées quand `PGDATABASE` est renseigné. Définir `AUTH_ORIGIN` pour l’origine exacte de l’application. Le cookie est sécurisé par défaut. Voir l’[ADR d’authentification locale](docs/adr/0003-auth-locale.md).

## API de progression

Compose charge le [catalogue fictif](content/campaign.json). Hors Compose, renseigner `CATALOG_MODE=fixture` pour activer la progression avec ce manifeste, ou fournir `CATALOG_MODE=production` et un `CATALOG_PATH` correspondant à un manifeste officiel valide.

Avec un cookie de session valide, `GET /api/progress` renvoie le mode du catalogue, sa version et les états des nœuds. `POST /api/progress/<nodeId>/start` utilise le même en-tête `Origin` que le login. Il renvoie 409 si un prérequis manque et 404 si le nœud est inconnu. Relancer le POST sur un nœud commencé conserve son état et sa date de début.

Pour la recette, lancer `docker compose exec api pnpm --filter @simulation-academy/api db:test` après application des migrations. Le sous-test « progression authentifiée » vérifie qu’un nouveau compte peut démarrer le premier nœud, que le second reste verrouillé avant validation, que le démarrage survit à la réouverture de l’API et qu’un autre compte conserve sa propre progression. Il vérifie aussi que le boss devient disponible même si la quête facultative n’est pas accomplie.

## Recette de la campagne

Démarrer Compose, appliquer les migrations et créer un compte avec la commande de la section « Compte local et session ». Ouvrir [la campagne](http://127.0.0.1:5173/campaign) et se connecter avec ce compte. Sur une session neuve, la recette attend les résultats suivants.

1. Sur ordinateur, la carte affiche un « Monde fictif » et le badge « Catalogue fictif ». Basculer sur « Liste » au clavier et ouvrir le même monde avec Entrée.
2. Sélectionner « Expérience fictive B ». Le panneau indique « Verrouillé », montre « Expérience fictive A » dans les prérequis et désactive « Ouvrir l’atelier ».
3. Sélectionner « Expérience fictive A » et activer « Ouvrir l’atelier ». L’URL se termine par `/lab/fixture-experiment-a` et la page affiche les onglets de l’atelier. Revenir au monde et vérifier l’état « En cours » après actualisation.
4. En largeur mobile, ouvrir la campagne et vérifier que la liste est proposée par défaut. Les vues carte et liste donnent accès aux mêmes destinations.

Les composants de campagne se testent avec `pnpm exec vitest run apps/web/tests/campaign.test.tsx`.

## Recette de l’atelier

Démarrer Compose, appliquer les migrations et se connecter dans la [campagne](http://127.0.0.1:5173/campaign) avec un compte local. Ouvrir « Monde fictif », sélectionner « Expérience fictive A » et cliquer sur « Ouvrir l’atelier ».

1. Vérifier les six onglets et le panneau « Objectifs ». Naviguer avec Tab puis Flèche droite ou gauche, ou avec Début et Fin lorsque l’onglet a le focus.
2. Ouvrir « Simulation » et vérifier que l’URL contient `?tab=simulation`. Recharger la page pour retrouver cet onglet. Le bouton Précédent revient à l’onglet précédent dans la même visite.
3. Dans « Carnet » ou « Mon code », vérifier le message de contenu vide. Dans le journal de mission, révéler les deux indices un par un et vérifier que les objectifs restent affichés.
4. Sur un compte neuf, ouvrir directement `http://127.0.0.1:5173/lab/fixture-experiment-b`. Un message indique que les prérequis sont incomplets et les onglets restent masqués.

Le panneau Simulation contient la démonstration technique Canvas de SA-010. Les tests de composants se lancent avec `pnpm exec vitest run apps/web/tests/workshop.test.tsx`.

## Recette de la démonstration Canvas

Dans l’atelier de l’Expérience fictive A, ouvrir « Simulation ». La démo est en pause à l’ouverture. Modifier le rayon et vérifier que « Position X » et la taille de l’orbite changent. Démarrer, puis modifier la fréquence et la vitesse de lecture. Mettre la démo en pause et vérifier que le temps simulé et la position restent fixes. Réinitialiser deux fois et vérifier un temps nul et la même position de départ pour le même rayon. Réinitialiser conserve les réglages et met la démo en pause.

Quitter l’onglet puis y revenir pour confirmer que la démo repart à l’état initial sans lecture automatique. Les mesures restent disponibles si le contexte Canvas 2D est indisponible.

```bash
pnpm exec vitest run packages/simulation-sdk/tests/orbit.test.ts apps/web/tests/orbit-simulation.test.tsx
```

## Recette Bronze et XP

Sur un compte local neuf, ouvrir [l’Expérience fictive A](http://127.0.0.1:5173/lab/fixture-experiment-a) après démarrage de Compose et exécution de `db:migrate`.

1. Vérifier que « Valider le Bronze » est désactivé avec zéro ou une case cochée.
2. Cocher les deux critères et cliquer sur « Valider le Bronze ». La boîte de récompense affiche « +100 XP ». Fermer avec Échap ou Continuer.
3. Actualiser. « Bronze obtenu » et « 100 XP cumulés » restent affichés. La récompense ne se rouvre pas.
4. Retourner à la campagne. L’expérience A est terminée et l’expérience B est disponible.

`docker compose exec api pnpm --filter @simulation-academy/api db:test` couvre également le refus serveur d’une checklist incomplète, les requêtes concurrentes, le retour arrière en cas d’erreur d’écriture et l’isolation de deux comptes.

## Recette du carnet

Après démarrage de Compose et exécution de `db:migrate`, connecter un compte local dans [le carnet](http://127.0.0.1:5173/journal). L’onglet « Carnet » de l’atelier propose le même éditeur avec le lien à l’expérience déjà renseigné.

1. Créer une note titrée « Observation fictive » avec `**Signal observé**` dans le corps. Avant la sauvegarde, vérifier « Brouillon non enregistré » et le texte en gras dans l’aperçu. Après « Enregistrer », la note apparaît dans la liste et l’état passe à « Enregistré ».
2. Modifier le titre et enregistrer à nouveau. Dans une fenêtre privée, se reconnecter avec le même compte et ouvrir la note. Le titre modifié et le corps doivent être présents.
3. Ajouter le texte de recette `<mark>HTML brut</mark>` et observer l’aperçu. Il ne rend pas de balise HTML brute. Le Markdown original reste modifiable dans le champ.
4. Supprimer la note avec le bouton de confirmation. Elle disparaît de la liste.
5. Pour vérifier l’isolation serveur et le CRUD, exécuter `docker compose exec api pnpm --filter @simulation-academy/api db:test`. Les requêtes d’un autre compte vers l’ID d’une note reçoivent 404.

## Recette du musée

Après démarrage de Compose et exécution de `db:migrate`, connecter un compte local dans [le musée](http://127.0.0.1:5173/museum). Depuis l’atelier de l’expérience fictive A, « Ajouter au musée » ouvre le formulaire avec l’expérience présélectionnée.

1. Saisir un titre et une courte description, puis cliquer sur « Créer la pièce privée ». Le détail montre le badge « Privée », la miniature de la démo, la date et l’expérience associée. La création est volontaire et possible avant Bronze sur une expérience accessible.
2. Modifier le titre et enregistrer. Revenir à la galerie, puis recharger. La carte porte le nouveau titre et donne accès au détail. Le lien « Ouvrir l’expérience » retourne à l’atelier.
3. Dans une fenêtre privée, se connecter avec un autre compte local et ouvrir la même URL de détail. Vérifier « Pièce introuvable » et l’absence de cette pièce dans la galerie de l’autre compte.
4. Si l’expérience B est disponible, créer une pièce liée à B pour voir « Miniature indisponible ». Le test de composant couvre également l’échec du chargement de la vignette.
5. Sur le compte propriétaire, supprimer la pièce de recette et confirmer. Elle disparaît de la galerie.

```bash
pnpm exec vitest run apps/web/tests/museum.test.tsx
docker compose exec api pnpm --filter @simulation-academy/api db:test
```

## Recette du QG et du parcours E2E

Avec Compose et les migrations à jour, ouvrir [le QG](http://127.0.0.1:5173/dashboard). Sur un compte neuf, vérifier le message de première visite et les compteurs à zéro. Démarrer l’expérience A, revenir au QG et vérifier que « Reprendre l’expérience » ouvre le même atelier. Après Bronze, le QG affiche la dernière victoire, 100 XP sur un compte neuf et l’expérience B comme prochaine action. Une pièce ajoutée au musée apparaît dans « Dernières créations ».

Pour lancer la recette automatisée, installer Chromium via Playwright et démarrer Docker.

```bash
pnpm install --frozen-lockfile
pnpm exec playwright install chromium
pnpm test:e2e
pnpm exec playwright show-report
```

Le script démarre et retire sa propre instance Compose et son volume. Les ports de recette sont 56173 et 56001, configurables via `E2E_WEB_PORT` et `E2E_API_PORT`. La recette exécute les tests PostgreSQL avant Playwright. Le rapport HTML est généré dans `playwright-report/` et les captures dans `test-results/`. La CI exécute le même script et publie ces fichiers comme artefacts.

## Catalogue Singularity

Lancer `pnpm dev` et ouvrir [le catalogue](http://127.0.0.1:5173/ui). Il est aussi accessible depuis l’accueil et dans l’environnement Compose, via le port web configuré.

Le catalogue utilise des données fictives pour présenter la navigation orbitale, les composants et les récompenses. Avec Tab, vérifier le lien « Aller au contenu », les éléments de navigation et les boutons. Entrée sélectionne un secteur disponible ou ouvre l’aperçu de récompense. Échap ferme l’aperçu. Le réglage système de réduction du mouvement désactive l’animation d’entrée.

## Vérifications

```bash
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

Vite produit le site statique dans `apps/web/dist`. Après compilation, `pnpm --filter @simulation-academy/api start` lance la version JavaScript de l’API. Le proxy est configuré pour le développement local.

## Valider le catalogue

Le manifeste [de recette](content/campaign.json) porte explicitement le mode `fixture`. Le package `@simulation-academy/content-schema` expose `createCatalogSchema(mode)` pour valider un document JSON déjà chargé. Le consommateur choisit le mode attendu. Le mode `production` attend 12 mondes, 69 expériences et 12 boss.

```bash
pnpm exec vitest run packages/content-schema/tests/catalog.test.ts
```

Le manifeste sépare la version du format (`schemaVersion`) de la version des données (`version`). Les IDs au format slug sont uniques parmi les mondes, expériences, boss et quêtes. Les prérequis utilisent ces IDs. L’appartenance à un monde compte aussi dans la détection des cycles.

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

## Phase post-MVP

La [roadmap](docs/ROADMAP.md) décrit les tickets de production et de compilation C++/WASM à valider avant leur implémentation. Voir la [cible de production](docs/deployment/PRODUCTION.md) et le [contrat des projets d’expérience](docs/experiences/BUILD_CONTRACT.md). Les commandes de développement ci-dessus restent applicables.

Le [template C++20/Raylib](templates/cpp-raylib/README.md) documente la compilation Linux et WebAssembly depuis WSL. Pour vérifier le manifeste de démonstration, lancer `pnpm simulation:validate --demo`.

Pour recetter la pile Nginx/API/PostgreSQL avec les images de production sur la boucle locale, suivre le [guide de production](docs/deployment/PRODUCTION.md#recette-locale-de-limage-de-production). Le Compose de développement garde ses commandes actuelles.

## Connexion GitHub facultative

Dans la navigation principale, ouvrir **Paramètres**. Une session locale reste nécessaire. Le parcours manuel et les simulations installées fonctionnent indépendamment de la connexion GitHub.

Pour une recette GitHub réelle, enregistrer une GitHub App avec la permission dépôt **Metadata: Read-only**, sans droit de compte, d’organisation ou d’écriture et sans webhook. L’installer sur **Only select repositories**, en sélectionnant uniquement `nathanda95/SimulationLabs`. Autoriser l’URL de retour correspondant à l’instance, par exemple `http://127.0.0.1:5173/api/github/callback` en local.

Fournir au serveur les variables `GITHUB_APP_CLIENT_ID`, `GITHUB_APP_CLIENT_SECRET`, `GITHUB_APP_INSTALLATION_ID` et `GITHUB_APP_REPOSITORY_ID`. L’identifiant du dépôt officiel est `1477243820`. Utiliser le fichier privé `.env` pour Compose local et le fichier privé existant de l’API pour la production. Après migration et redémarrage de l’API, le bouton doit être activé. Consulter [la documentation GitHub App](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/generating-a-user-access-token-for-a-github-app).

Dans **Paramètres**, autoriser GitHub et vérifier que le login s’affiche. Cliquer sur **Déconnecter GitHub**, puis vérifier que la session locale, la progression et les simulations restent accessibles. Ce bouton supprime l’association locale. Pour retirer aussi la permission côté fournisseur, révoquer l’application dans les paramètres GitHub. L’état affiché correspond à la dernière autorisation vérifiée et n’est pas synchronisé automatiquement. Le serveur utilise le jeton pendant le retour OAuth puis l’abandonne. Aucun jeton GitHub n’est enregistré en base ou envoyé au navigateur. Le secret client reste dans la configuration privée de l’API.
