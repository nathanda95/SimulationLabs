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
