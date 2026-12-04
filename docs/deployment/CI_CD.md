# CI/CD et promotion indépendante

## État actuel

`.github/workflows/ci.yml` lance les suites qualité et Chromium sur push et pull request. La recette navigateur utilise Docker Compose et PostgreSQL isolés. Aucune publication ou promotion n’est configurée.

## Plateforme — DEP-001 et DEP-002

Les changements de `apps/`, `packages/`, contenu consommé, lockfile, scripts, outillage ou infrastructure plateforme déclenchent les vérifications existantes, le build et les images de production. Vérifier les changements des workflows et chemins partagés eux-mêmes. La publication sur `main` vérifiée prépare un descripteur de release avec SHA Git complet, digests web/API, compatibilité migration et métadonnées nécessaires au déploiement. Promouvoir la paire ensemble après réussite, sans remplacer la release active sur échec.

## Simulations — DEP-007 et DEP-008

- Découvrir les manifests au checkout et aux révisions avant/après ; comparer la plage complète du push ou la base de fusion pertinente de la PR. Inclure les deux chemins d’un renommage, les suppressions, ressources et fichiers imbriqués. En cas de base introuvable, journaliser et revalider le domaine concerné de façon conservatrice.
- Une modification locale cible son projet ; une modification partagée cible ses consommateurs déclarés ou tous les consommateurs si l’impact ne peut être déterminé. Une suppression retire la découverte future et conserve les releases existantes. Une matrice vide aboutit à un résultat explicite. Le dispatch manuel accepte un ID validé ou tous les projets.
- Valider les manifests avant la matrice. Compiler les cibles activées et exécuter les tests disponibles. Les projets draft peuvent être testés sans promotion et les archived sont exclus du cycle automatique. Clé de cache par ABI, toolchain et dépendances ; cache distinct selon le niveau de confiance. La matrice doit laisser finir les builds indépendants.
- Construire sur des runners GitHub hébergés avec lecture minimale, sans jeton de publication ni secrets ; désactiver la persistance des identifiants checkout. La promotion isolée sur `main` identifie source, workflow et bundle dans le même run, vérifie le résultat du projet et publie avec le seul droit requis. Elle traite les sorties en données et n’exécute pas de script provenant du bundle. Les PR ne publient jamais. [Permissions de publication GitHub](https://docs.github.com/en/packages/managing-github-packages-using-github-actions-workflows/publishing-and-installing-a-package-with-github-actions).
- Définir une promotion sérialisée par canal et simulation. Vérifier que le candidat est toujours autorisé et courant avant de déplacer le pointeur ; une ancienne exécution qui finit tard ne le fait jamais remonter. Les builds validés sont promus individuellement et l’échec d’une simulation conserve sa précédente version.

Un push mixte peut avancer les deux pipelines. Une simulation seule laisse les images web/API actives. Aucun build ou résultat GitHub ne crédite d’XP.

## Récupération sortante

Un service systemd de type oneshot et un timer configurable (deux minutes au départ) lisent les promotions GHCR avec accès lecture. Verrous par canal pour éviter les exécutions concurrentes ; coordination commune pour maintenance, sauvegarde et rétention. État durable actif/précédent/candidat et journaux sans secrets. Ignorer une version déjà installée, vérifier les digests et rendre les relances idempotentes. Plateforme : sauvegarde → migration → démarrage → readiness → promotion. Un rollback d’images exige une compatibilité DB vérifiée. En cas contraire, arrêter la promotion et suivre la procédure de restauration approuvée, avec évaluation des écritures intervenues. Simulations : installer indépendamment selon [PUBLICATION](../experiences/PUBLICATION.md). Prévoir exécution manuelle du même service, arrêt du timer et procédure de reprise.

## Recette DEP-007

Le workflow **Simulations** découvre les projets à chaque changement concerné et affiche un job par cible activée. Les presets CMake doivent s’appeler `native` et/ou `web` et se trouver dans le répertoire `build.sourceDir`. La cible CMake vient du manifeste. Linux utilise GCC 13 et CTest si des tests sont enregistrés. Web utilise Emscripten 3.1.74 et archive la sortie complète après vérification de l’entrée HTML, de JavaScript et de WASM. Le cache natif ccache sépare événements, architecture et projet. Une matrice vide saute le build ; une défaillance n’annule pas les autres jobs. Les entrées invalides sont refusées à la planification. GitHub limite une matrice à 256 jobs ; si nécessaire, lancer un projet à la fois. [Syntaxe GitHub Actions](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax).

Le projet technique `demo-raylib` est une entrée séparée. Un changement du template reconstruit cette démo. Les projets déjà copiés sont autonomes. Placez les dépendances partagées sous `tooling/simulation/shared/<id>/` et déclarez ces IDs dans `sharedDependencies` des projets consommateurs. Les changements communs du planificateur ou des schémas sélectionnent tous les projets actifs. En CI, `content/catalog.production.json` est le chemin conventionnel du catalogue officiel lorsqu’il sera fourni. Un projet ready exige ce catalogue ; les projets draft peuvent être testés sans lui, et les projets archived sont exclus.

Depuis la racine, avec les prérequis du [template](../../templates/cpp-raylib/README.md) :

```bash
nvm use
pnpm install --frozen-lockfile
node --experimental-strip-types tooling/simulation/plan.mjs --project demo-raylib
node --experimental-strip-types tooling/simulation/plan.mjs --project all
artifacts=$(mktemp -d)
node --experimental-strip-types tooling/simulation/build.mjs --directory templates/cpp-raylib --target native --artifact "$artifacts"
source ~/emsdk-3.1.74/emsdk_env.sh
node --experimental-strip-types tooling/simulation/build.mjs --directory templates/cpp-raylib --target web --artifact "$artifacts"
tar -tzf "$artifacts/demo-raylib-web.tar.gz"
```

Attendre les deux cibles dans la matrice et les fichiers HTML, JS, WASM et .data dans l’archive. Pour vérifier le diff d’une branche, passer `--before <SHA-de-base> --head <SHA-de-tête>` au planificateur, avec `--pr` pour comparer à la base de fusion. Vérifier qu’un asset modifié ne sélectionne que son projet, qu’un fichier partagé cible ses consommateurs et qu’une modification React seule laisse la matrice vide.

Après l’arrivée du workflow sur GitHub, utiliser **Actions → Simulations → Run workflow** avec `demo-raylib`, puis `all`. Sur une branche de recette, vérifier également qu’un build invalide est signalé sans annuler les autres. Le bundle Web est un artefact temporaire de CI ; sa publication durable relève de DEP-008.

## Mise en place de DEP-002

La CI publie les images API et Web, par SHA Git, uniquement sur `main` après qualité et Playwright réussis. Une release OCI `run-N` référence les deux digests ensemble et l’empreinte du journal SQL embarqué. Le workflow Simulations publie ses propres releases OCI avec les bundles qui ont réussi. Un build simulation seul ne lance pas la publication plateforme. Deux flux séparés permettent au serveur de traiter ces mises à jour indépendamment.

### Amorçage GHCR privé

Préparer les packages avant le premier workflow de publication. À partir d’un terminal autorisé avec ORAS 1.3.0, publier un petit marqueur fictif `bootstrap` par package, comme lors de la recette DEP-005. Utiliser un jeton classique temporaire `write:packages` limité à cette opération et le révoquer après. N’ajouter aucune annotation qui rattacherait le package à un dépôt pendant cette première création.

```bash
printf '%s\n' 'Marqueur fictif de recette' > bootstrap.txt
for name in api web platform-releases simulations-releases; do
  oras push "ghcr.io/nathanda95/simulationlabs-$name:bootstrap" \
    --artifact-type application/vnd.simulationlabs.bootstrap.v1 bootstrap.txt:text/plain
done
```

Vérifier **Private** pour les quatre packages. Dans les paramètres de chaque package, donner au dépôt `nathanda95/SimulationLabs` le rôle **Write** sous **Manage Actions access**. Ajouter le même marqueur au package de chaque simulation ready avant sa première publication. La CI exige un marqueur lisible avec le jeton du job et un refus d’obtenir un jeton anonyme pour le package. Ce contrôle évite de publier dans un package public, y compris si le dépôt source est public. [Droits GHCR](https://docs.github.com/en/packages/learn-github-packages/configuring-a-packages-access-control-and-visibility).

### Préparer le serveur

- Installer ORAS 1.3.0 dans le PATH du service. Vérifier que les images publiées correspondent à l’architecture Ubuntu. Les runners actuels produisent des images Linux amd64.
- Sous le compte qui exécutera le service, authentifier Docker et ORAS avec le même jeton classique dédié `read:packages`, passé sur stdin. Le compte doit avoir accès aux packages privés. Conserver les fichiers d’identifiants hors du dépôt, accessibles à ce seul compte. Révoquer et remplacer le jeton avant expiration. [Authentification GHCR](https://docs.github.com/en/packages/working-with-a-github-packages-registry#authenticating-to-the-container-registry).
- Préparer la configuration Compose de production et le catalogue officiel. Le script s’exécute depuis une copie opérateur dans `/opt/simulation-labs/repository`. Installer les unités de `infrastructure/production/` et créer `/etc/simulation-labs/deploy.env` avec les chemins `COMPOSE_PROJECT`, `COMPOSE_ENV_FILE`, `SIMULATION_STORAGE`, `DEPLOY_STATE_DIR`, `BACKUP_DESTINATION` et `BACKUP_KEY_FILE`. Dédier le répertoire d’état à ce seul projet. Vérifier la destination externe avant le démarrage.
- Les unités fournies utilisent le compte systemd root. Configurer l’authentification sous ce compte ou adapter l’unité à un exploitant dédié disposant des droits Docker et fichiers nécessaires. Éviter d’enregistrer le jeton dans le fichier d’environnement de l’unité.

### Recette manuelle avant activation du timer

Lancer les tests Python et valider les fichiers GitHub Actions. Sur un projet isolé, exécuter manuellement le service plateforme, puis le service simulations. Contrôler que `platform.json` indique `active`, que les conteneurs utilisent la paire de digests attendue et que `simulations.json` avance indépendamment. Recetter un échec santé avant la mise en service.

```bash
PYTHONDONTWRITEBYTECODE=1 python3 -m unittest discover -s infrastructure/production -p '*_test.py'
sudo systemctl start simulationlabs-deploy@platform.service
sudo systemctl start simulationlabs-deploy@simulations.service
```

Une base déjà migrée sans état de déploiement exige une reprise opérateur avec `--backup-existing`. Une interruption en phase normale reprend le candidat avant de consulter des releases plus récentes. En cas d’échec, consulter l’état avant toute intervention. `rolled_back` signifie que la paire précédente a redémarré. `recovery_required` exige une décision humaine si le schéma diffère. Garder la pile arrêtée, examiner l’archive et recetter la restauration sur une base isolée. `--retry` autorise la reprise du candidat journalisé après diagnostic. Il ne valide pas une restauration.

Activer les timers seulement après validation du déploiement isolé et accord explicite de mise en service. Les services interrogent GHCR en sortie et ne publient aucun port entrant.

```bash
sudo systemctl enable --now simulationlabs-deploy@platform.timer
sudo systemctl enable --now simulationlabs-deploy@simulations.timer
```

## Canal éditorial SA-020-A2

Le workflow [Contenu pédagogique](../../.github/workflows/content.yml) valide la fixture et, dès sa remise, `content/pedagogical/` en mode production. Il contrôle les métadonnées et ressources avec le même chargeur que l’API et vérifie les associations aux manifestes de projets. Une modification limitée à ce dossier ne déclenche ni une construction plateforme ni une construction des simulations.

Sur un push autorisé de `main`, la chaîne assemble une archive déterministe et publie un artefact OCI par SHA dans `ghcr.io/nathanda95/simulationlabs-content-releases`. Le package doit être initialisé en privé avec le tag de bootstrap et autoriser GitHub Actions avant la première publication. La visibilité est vérifiée avant publication. Les textes en cours de rédaction restent hors Git public. Le workflow ne publie pas la fixture.

La consommation serveur est sortante, **sur digest approuvé**. Elle utilise l’image API active et le même verrou que la promotion plateforme. Un catalogue incompatible est refusé avec les binaires actifs ; livrer d’abord une release plateforme compatible. Voir [activation éditoriale](PRODUCTION.md#activation-du-canal-éditorial).

### Délai de récupération de la plateforme

GitHub Actions publie la release dans GHCR. Ubuntu la récupère automatiquement au prochain passage du timer. Le complément `simulationlabs-deploy@platform.timer.d/poll.conf` règle la vérification plateforme toutes les 30 secondes après la fin du dernier passage, avec une précision de 5 secondes. Le téléchargement, la sauvegarde, la migration et les contrôles de santé s’ajoutent à ce délai. Le timer des simulations conserve sa fréquence.

Pour installer le complément depuis la racine du dépôt Ubuntu :

```bash
sudo install -D -m 0644   infrastructure/production/simulationlabs-deploy@platform.timer.d/poll.conf   /etc/systemd/system/simulationlabs-deploy@platform.timer.d/poll.conf
sudo systemctl daemon-reload
sudo systemctl restart simulationlabs-deploy@platform.timer
systemctl list-timers 'simulationlabs-deploy@platform*'
```
