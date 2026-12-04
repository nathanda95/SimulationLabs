# Publication et registre des simulations

DEP-008 publiera des bundles OCI privés dans GHCR. Les rapports et artefacts CI facilitent le transfert au job de promotion ; GHCR conserve les versions validées. Le serveur lit chaque package par digest approuvé. Les builds natifs peuvent être conservés pour consultation technique, sans exécution en production ni entrée navigateur.

## Identité et contrat de lecture

Version immuable identifiée par ID de nœud, SHA Git complet et digest OCI. Une même paire ID/SHA ne peut être réassignée à un digest différent sans arbitrage explicite ; replays du même digest idempotents. Le descripteur comprend version de schéma, monde, date de publication UTC, provenance, métadonnées toolchain, index des fichiers avec tailles et hashes, entrée Web si disponible et état de disponibilité côté installation. Pointeur `latest` par simulation, mis à jour seulement après validation. Les états du journal de build sont distincts des états de disponibilité.

Contrat privé v1 proposé : liste et détail par ID de catalogue, versions par SHA/digest, URL de lancement autorisée et métadonnées. Résultats possibles : disponible, aucune version Web, indisponible. Aucune fuite de chemins disque, jetons ou détails CI sensibles. L’API authentifiée consomme le registre et contrôle l’accès ; React peut découvrir les versions sans rebuild. Les statuts fonctionnels de SA-029 proviennent d’un contrat de lecture distinct ou d’une projection compatible.

## Installation et conservation

Sur `/opt/simulation-labs/data/simulations`, écrire dans un staging du même système de fichiers sous verrou. Vérifier identité, provenance et digest du package, vérifier chemins et types de fichiers avant extraction, puis tailles/checksums, ressources et entrée. Renommer atomiquement la version dans son emplacement immuable. Publier le registre par remplacement atomique après vérification que l’URL fonctionne. Après interruption, réconcilier staging et versions orphelines ; la lecture continue d’utiliser le dernier registre publié. Un rollback repointe sur un digest validé déjà installé ou réinstallé. Le serveur n’exécute pas le C++ ni le JavaScript des bundles.

Paramétrer la rétention locale et GHCR ; protéger le dernier bon, les versions référencées par musée et sauvegardes, et les candidats en cours. Chaque version du musée peut stocker une référence immuable et durable au format simulation:ID:SHA:digest, contrôlée contre le registre. La sauvegarde DEP-003 vérifie ces références avant de valider la copie. La suppression ou l’archivage des sources arrête les mises à jour automatiques, sans effacer l’historique.

## Contrat et exploitation de DEP-008

Le job `publish` utilise ORAS 1.3.0 et des droits GitHub séparés des builds. La publication d’un projet ready est déclenchée par un tag de simulation porté par un commit de `main`, avec le bundle Web et le témoin natif réussi quand le natif est activé. Chaque résultat est traité indépendamment. Le package privé `ghcr.io/nathanda95/simulationlabs-simulations-releases` stocke les bundles sous `build-<id>-<sha-complet>`. Le digest affiché par le job est la référence d’installation. Les références historiques par projet restent lisibles. Vérifier que le package GHCR reste privé. Un projet draft est limité à la recette OCI locale.

L’opérateur sélectionne le digest issu du job autorisé. L’installateur fait une récupération sortante par digest, vérifie le manifeste OCI brut, ses annotations de provenance et le contenu du bundle. Les annotations sont des métadonnées et la confiance provient du digest approuvé issu du job autorisé. La récupération périodique sera branchée par DEP-002. L’installateur ne contient aucune compilation. [Commandes ORAS](https://oras.land/docs/1.3/commands/use_oras_cli/).

```bash
python3 tooling/simulation/oci.py install \
  --ref 'ghcr.io/nathanda95/simulationlabs-<id>@sha256:<digest>' \
  --id '<id>' --commit '<sha-complet>' --root /opt/simulation-labs/data/simulations
python3 tooling/simulation/oci.py activate \
  --id '<id>' --commit '<sha-complet>' --root /opt/simulation-labs/data/simulations
```

La commande install active uniquement la première version, sauf `--activate` explicite. La commande activate accepte une version historique présente et conserve toutes les autres. Aucun nettoyage de versions installées n’est automatique avant le suivi des références de SA-024. Seuls les répertoires de staging d’une installation interrompue sont récupérés sous verrou. Le format prend en charge les fichiers et dossiers ordinaires avec des chemins ASCII composés de lettres, chiffres, point, tiret ou soulignement. Les liens, doublons et traversées sont refusés. Les budgets opérationnels sont de 512 Mio et 20 000 entrées par bundle.

Les routes authentifiées `GET /api/simulations`, `GET /api/simulations/:id` et `GET /api/simulations/:id/:commit/launch` lisent le registre directement. Le lancement délivre une URL de capacité valable dix minutes pour un projet et une version. Elle est à traiter comme un identifiant privé et expire aussi au redémarrage de l’API. L’origine d’assets n’expose que les fichiers indexés et refuse l’API applicative. Sa politique CSP autorise l’origine plateforme comme parent et impose le sandbox. À l’ouverture réelle du domaine, configurer aussi Access sur l’origine dédiée et tous ses chemins. [Isolation Web](../adr/0008-isolation-web.md).

## Recette sur un layout OCI local

Prérequis : ORAS 1.3.0 dans le PATH, Python 3, Chromium Playwright et le bundle de la démo produit par [DEP-007](../deployment/CI_CD.md#recette-dep-007). Les deux SHA suivants sont des identifiants fictifs de recette.

```bash
fixture=$(mktemp -d)
for version in 1 2; do
  sha=$(printf 'DEP-008 fixture %s' "$version" | sha1sum | cut -d' ' -f1)
  digest=$(python3 tooling/simulation/oci.py publish --layout --fixture \
    --project templates/cpp-raylib/simulation.json \
    --bundle "$artifacts/demo-raylib-web.tar.gz" \
    --ref "$fixture/layout:$sha" --commit "$sha")
  python3 tooling/simulation/oci.py install --layout \
    --root "$fixture/storage" --ref "$fixture/layout@$digest" \
    --id demo-raylib --commit "$sha" --activate
done
python3 -m json.tool "$fixture/storage/registry.json"
```

Vérifier deux versions et `latest` égal au second SHA. Une installation avec un autre SHA pour le même digest doit échouer sans modifier `registry.json`. Tester le retour à l’ancien SHA avec `activate`. Pour la recette navigateur, appliquer au Compose de [production locale](../deployment/PRODUCTION.md#recette-locale-de-limage-de-production) les paramètres suivants, dans un projet de recette dédié : `SIMULATION_STORAGE` avec le chemin absolu de `$fixture/storage`, `SIMULATION_ASSET_ORIGIN=http://127.0.0.1:18081` et `SIMULATION_ASSET_PORT=18081`. Le dossier doit être lisible par l’UID de l’API. Créer un compte de recette via la CLI prévue par DEP-001 et lancer :

```bash
read -rs -p 'Mot de passe du compte de recette : ' sa_password; printf '\n'
printf '%s' "$sa_password" | \
  SIMULATION_TEST_APP=http://127.0.0.1:18080 \
  SIMULATION_TEST_ASSETS=http://127.0.0.1:18081 \
  SIMULATION_TEST_EMAIL=recette@example.invalid node tooling/simulation/smoke.mjs
unset sa_password
```

Le contrôle ouvre les deux versions en iframe et vérifie WASM, .data, MIME et refus des accès sans session ou avec un jeton invalide. Vérifier que le job GHCR publie et que le pull fonctionne avec le premier projet ready approuvé. Recetter séparément la session Access sur les deux origines avant la mise en ligne.

## Choisir une source dans l’atelier

L’onglet Simulation propose la démo éditoriale si une référence explicite projet + SHA est publiée pour l’expérience. Le lecteur « Ma simulation » suit le dernier build Web installé au prochain lancement ou rechargement. Une preuve GitHub reste indépendante.

Pour associer un projet personnel, renseigner `SIMULATION_BINDINGS_PATH=/var/lib/simulation-labs/content/simulation-bindings.json` dans l’environnement de production. L’opérateur dépose le fichier JSON ci-dessous dans le répertoire hôte monté en lecture seule sous ce chemin. Utiliser l’UUID du compte Academy, l’ID canonique de l’expérience et l’ID déclaré dans `simulation.json`. Le fichier est facultatif. Une cible `native` indique l’absence de cible navigateur.

```json
[
  {
    "userId": "f107d04c-0fbd-4bdd-961b-0f49773d64f8",
    "experienceId": "fixture-experiment-a",
    "projectId": "demo-raylib",
    "target": "web"
  }
]
```

L’association est chargée au démarrage de l’API. Une installation ultérieure est lue directement dans le registre sans redémarrage. Le chargement de la page HTML dans l’iframe ne certifie pas la réussite de l’initialisation propre au bundle. Les commandes internes restent celles du bundle et aucun canal de messages n’est activé.

### Historique des builds dans l’atelier

Dans Simulation → Ma simulation, ouvrir Historique des builds. Les versions Web installées viennent du registre local. Les tentatives récentes viennent des jobs par projet du workflow Simulations du dépôt officiel pour `main` et les tags `sim/…`. Les deux états restent indépendants. Une compilation réussie peut apparaître avant l’installation de son bundle. Le lecteur continue de proposer le dernier Web installé si une tentative échoue.

La lecture des huit derniers runs utilise le dépôt public côté serveur. Les réponses GitHub sont mises en cache deux minutes. Le serveur réutilise les jobs terminés tant que le run et son numéro de tentative restent identiques. En cas d’erreur, une nouvelle lecture est possible après quinze secondes. Les tentatives plus anciennes peuvent être consultées dans GitHub Actions. [API des jobs GitHub Actions](https://docs.github.com/en/rest/actions/workflow-jobs).

## Publier un projet personnel par tag

Depuis un commit déjà poussé sur `main` qui contient un projet personnel `ready` avec une cible Web :

```bash
git tag -a sim/exp-001/v0.1.0 -m 'Expérience 01 — build Web'
git push origin refs/tags/sim/exp-001/v0.1.0
```

Le tag sélectionne le projet par son ID. Le workflow vérifie que le commit appartient à `main`, compare le manifeste avec le catalogue officiel, construit le Web et la cible native si activée, puis publie par SHA. Les pushes sur une branche peuvent compiler pour contrôle. La promotion du bundle personnel est déclenchée par le tag.

Le tag valide le projet contre `tooling/simulation/catalog-identities.json`, projection technique versionnée du catalogue actif. Le fichier contient la version et les couples ID/monde des expériences et boss, sans titre, contenu pédagogique ni ressource. L’opérateur régénère la projection depuis le catalogue approuvé lors d’une modification des identifiants. Au premier tag, le workflow peut créer un marqueur de paquet pour le projet puis vérifie le refus de lecture anonyme avant d’envoyer le code compilé. [Visibilité initiale dans GHCR](https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-container-registry#pushing-container-images).

Renseigner une fois `SIMULATION_PROJECT_OWNER_ID` avec l’UUID du compte propriétaire Academy dans l’environnement de production. L’API associe à ce compte les projets de même ID que les expériences du catalogue officiel. Lorsqu’un build `exp-001` est installé, il prend la place du build personnel fictif de recette à l’ouverture du lecteur. Les associations explicites des autres comptes et les références officielles de démonstration suivent leur configuration existante.
