# Production sur serveur personnel

Cible à valider via DEP-001, DEP-005 et DEP-002. Le dépôt officiel est `nathanda95/SimulationLabs`, branche `main`.

| Élément | Cible |
|---|---|
| Hôte | Ubuntu à domicile ; version, architecture, RAM et espace à relever |
| Répertoire | `/opt/simulation-labs` (proposé) |
| Entrée locale | Nginx sur `127.0.0.1:18080` (sous réserve de disponibilité) |
| Accès extérieur | HTTPS et DNS Cloudflare, tunnel sortant, Access limité au propriétaire |
| Services | Nginx sert le build Vite et transfère `/api` vers Fastify ; PostgreSQL et l’API sans publication de port |
| Données | Volume DB et stockage persistant des simulations distincts ; sauvegardes hors serveur |
| Secrets | Sur l’hôte à accès restreint ou dans les paramètres sécurisés GitHub ; injection au runtime ; aucune valeur dans images ou journaux |

Le connecteur cloudflared sur l’hôte atteint uniquement les listeners de boucle locale prévus. La cible plateforme est `https://simulation-lab.nathanda95.fr`. L’origine dédiée aux bundles est `https://simulations.nathanda95.fr`. Access protège chaque hôte et chaque chemin, avec validation du jeton par le tunnel ou l’origine. Aucun port entrant supplémentaire sur la box ; déploiement sans SSH entrant ni runner sur le serveur. [Configuration Tunnel](https://developers.cloudflare.com/tunnel/get-started/) · [Validation Access](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/application-token/).

## Première installation et contrôles

1. Relever `uname -m`, `free -h`, `df -h`, `ss -ltn`, les services Docker existants et la version Compose. Réserver un nom de projet et des ressources distinctes. Vérifier les flux sortants vers Cloudflare, GHCR et les services de sauvegarde.
2. En recette locale, valider le Compose de production, démarrer DB, sauvegarder avant toute migration d’une base existante, exécuter le job de migration unique, puis démarrer l’API et Nginx. Distinguer la liveness HTTP de la readiness DB/schéma et vérifier le trajet Nginx → API.
3. Créer le compte propriétaire via la CLI existante et stdin sur l’hôte. Garder les inscriptions publiques désactivées. Configurer l’origine HTTPS exacte et le cookie `__Host-` Secure sans Domain. Refuser les origines étrangères, contrôler les en-têtes proxy de confiance, maintenir les protections de propriété et le rate limit. Exclure les réponses privées du cache partagé.
4. Recetter l’authentification et la persistance après recréation, puis restaurer une sauvegarde dans une instance isolée. Autoriser la première exposition seulement après validation DEP-003, DEP-005 et accord explicite du Product Owner.
5. Avec DEP-004, suivre santé, digests actifs, migrations, état du registre, âge de la dernière sauvegarde, espace disque et historique. Vérifier rotation, alertes et reprise après reboot. Diagnostic de base avec `systemctl status`, `journalctl -u`, `docker compose ps` et l’historique de promotion, sans afficher l’environnement ou les jetons.

La mise en service technique peut être validée sur fixture en environnement isolé. Le catalogue officiel reste livré via SA-020 et ne se déduit pas de la fixture.

## Recette locale de l’image de production

Depuis la racine du dépôt sous WSL, avec Docker Compose v2. Le nom de projet et le port ci-dessous sont réservés à cette recette. Vérifier qu’ils sont libres avant de commencer. Cette configuration sert la fixture sur la boucle locale HTTP, avec le mode de session de recette. Ne pas l’associer à un tunnel.

```bash
umask 077
cp -n infrastructure/production/production.env.example .env.production
chmod 600 .env.production
```

Éditer `.env.production` une fois. Générer séparément les deux mots de passe dans le fichier, sans les réutiliser. Pour cette recette, renseigner `PROD_WEB_PORT=18080`, `AUTH_ORIGIN=http://127.0.0.1:18080`, `AUTH_COOKIE_SECURE=false`, `CATALOG_MODE=fixture` et le chemin **absolu** de `content/campaign.json` dans `CATALOG_FILE`. Si le port est pris, changer ensemble le port et l’origine. Le serveur Fastify accepte cette exception uniquement pour la fixture sur `127.0.0.1`.

```bash
prod() {
  docker compose --env-file .env.production -f infrastructure/production/compose.yml -p simulation-labs-recette "$@"
}
prod config --quiet
prod up --build --wait --wait-timeout 120
prod ps -a
curl --fail http://127.0.0.1:18080/api/health
```

Attendre `healthy` pour `db`, `api` et `web`, et `Exited (0)` pour `migrate`. L’API vérifie à chaque contrôle de readiness sa disponibilité, la connexion SQL et le journal complet des migrations embarquées. Le processus d’initialisation PostgreSQL crée un rôle applicatif propriétaire de sa seule base, sans privilège d’administration du cluster. Le conteneur API fonctionne avec l’utilisateur non privilégié de l’image Node. Seul Nginx publie un port, lié à `127.0.0.1`.

```bash
read -rs -p 'Mot de passe du compte de recette : ' sa_password; printf '\n'
printf '%s' "$sa_password" | prod exec -T api node apps/api/dist/commands/create-account.js \
  recette@example.invalid "Compte de recette"
unset sa_password
```

Ouvrir `http://127.0.0.1:18080/dashboard`, se connecter, ouvrir le Carnet et créer une note. Exécuter `prod up --force-recreate --wait --wait-timeout 120`, puis se reconnecter et retrouver la note. `prod down` arrête la recette et conserve les données. Le volume des simulations est distinct du volume DB et disponible en lecture seule pour l’API ; aucun bundle n’est présent dans l’image React ou exposé via Nginx.

## Préparer l’installation sur le serveur

Utiliser un autre nom de projet et un fichier d’environnement de production distinct, accessible seulement à l’exploitant. Le fichier d’exemple donne les valeurs HTTPS et Secure. Fournir un catalogue officiel vérifié avec `CATALOG_MODE=production`. Changer les valeurs de mot de passe dans l’environnement ne modifie pas les rôles d’une base déjà créée ; appliquer la rotation en base avec une procédure dédiée. Sauvegarder avant migration d’une base existante. Utiliser uniquement `config --quiet` dans les diagnostics qui pourraient être partagés.

Pour préparer le futur tunnel, réserver le service d’origine `http://127.0.0.1:18080` et une application Access couvrant le domaine et tous les chemins, réservée à l’identité du propriétaire. Lors de DEP-005, recetter la validation Access et le refus sans jeton, puis la session applicative. Nginx supprime les en-têtes de transfert fournis et Fastify ne leur fait pas confiance ; la limite de connexions utilise l’adresse proxy, acceptable en mode propriétaire unique jusqu’à l’audit. N’activer ni DNS public ni route Tunnel à cette étape. La configuration réelle attend les sauvegardes, l’audit et l’accord de mise en ligne.

## Origine dédiée des simulations

Le port local `18081` de Nginx est distinct de la plateforme. Renseigner `SIMULATION_ASSET_ORIGIN` pour activer le registre et les URLs de lancement. En production, utiliser `SIMULATION_ASSET_ORIGIN=https://simulations.nathanda95.fr`. Le tunnel futur cible ce port via une seconde application Access réservée au propriétaire. L’accès direct exige aussi une capacité temporaire donnée par l’API de la plateforme. Pour la recette locale, les ports de boucle locale 18080/18081 suffisent. Voir [publication et recette](../experiences/PUBLICATION.md).

Les protections et la matrice de recette de l’identité propriétaire sont décrites dans [la recette de sécurité](SECURITY.md).

### Connexion Access unique pour l’atelier

Pour ouvrir les simulations depuis une nouvelle session navigateur, protéger les deux noms d’hôte exacts dans une seule application Access autohébergée. Associer `simulation-lab.nathanda95.fr` et `simulations.nathanda95.fr` à la même politique d’accès et activer **Eager redirect cookie** dans les paramètres de cookies. Access établit les deux sessions pendant la connexion initiale à la plateforme. L’iframe utilise ensuite le cookie de l’origine dédiée. [Cookies des applications multidomaines](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/#multi-domain-applications).

1. Relever l’audience de l’application plateforme existante et sauvegarder le YAML actif de cloudflared. Dans la règle privée de l’origine de simulations, conserver la validation Access et ajouter l’audience plateforme aux audiences admises le temps de la migration. Valider le YAML et recharger cloudflared.
2. Regrouper les noms d’hôte dans l’application plateforme, activer la redirection anticipée des cookies, puis retirer le doublon de l’application dédiée en fonction des conflits de destination signalés par Access. Pendant la bascule, conserver la validation des jetons sur les routes privées du tunnel.
3. Depuis une fenêtre privée, ouvrir uniquement la plateforme, s’authentifier, ouvrir l’Expérience 01 et lancer les deux sources de simulation. Les requêtes vers `index.html` et `index.wasm` doivent réussir directement. Une requête anonyme indépendante vers un bundle privé doit rester refusée.
4. Après recette, retirer l’ancienne audience de la règle privée de l’origine de simulations. Les règles publiques du partage éventuel restent limitées aux chemins détaillés dans [PUBLIC_SHARES](PUBLIC_SHARES.md).

Cette migration porte sur Access et cloudflared. L’origine des bundles reste distincte et l’API continue de délivrer la capacité de lecture par version.

## Première mise en ligne avec le catalogue fictif

Décision du Product Owner du 2 décembre 2026. La première version en ligne utilisera le catalogue fictif derrière Cloudflare Access, sur `simulation-lab.nathanda95.fr`. L’application le signale comme fictif. La session Academy reste sécurisée et les deux hôtes restent réservés au propriétaire pendant la recette de mise en service.

```dotenv
AUTH_ORIGIN=https://simulation-lab.nathanda95.fr
AUTH_COOKIE_SECURE=true
CATALOG_MODE=fixture
ALLOW_FIXTURE_ON_HTTPS=true
SIMULATION_ASSET_ORIGIN=https://simulations.nathanda95.fr
```

Renseigner `CATALOG_FILE` avec le chemin absolu lisible du manifeste versionné `content/campaign.json`. Le catalogue officiel reste requis par défaut. Lors de sa livraison, basculer `CATALOG_MODE=production`, remettre `ALLOW_FIXTURE_ON_HTTPS=false` et appliquer la procédure de migration de catalogue adaptée. Suivre la [supervision](MONITORING.md) et le [déploiement](CI_CD.md) pour le service et ses timers.

## Activation du canal éditorial

À réaliser lors de SA-020-C sur un clone et avec sauvegarde. Le catalogue actuellement en service reste la source tant que les variables suivantes ne sont pas configurées.

- `EDITORIAL_STORAGE` : chemin absolu hôte du stockage des versions. Réserver son écriture à l’opérateur. Le répertoire est monté en lecture seule dans l’API.
- `EDITORIAL_ROOT=/var/lib/simulation-labs/content/active`
- `CONTENT_CATALOG_PATH=/var/lib/simulation-labs/content/active/catalog.json`
- `CATALOG_MODE=production`, `ALLOW_FIXTURE_ON_HTTPS=false`.

Le premier basculement exige une version de repli vérifiée, un répertoire `sha256-<digest>` et un lien relatif `active` vers cette version. Il fait partie de la migration SA-020-C. Pour une promotion ultérieure, authentifier ORAS avec le jeton de lecture déjà autorisé pour le nouveau package, puis lancer sur Ubuntu :

```bash
python3 infrastructure/production/deploy-content.py \
  --project "$COMPOSE_PROJECT" --env-file "$COMPOSE_ENV_FILE" \
  --state-dir "$DEPLOY_STATE_DIR" --editorial-storage "$EDITORIAL_STORAGE" \
  --digest "$CONTENT_DIGEST"
```

Le script extrait dans une zone temporaire, refuse traversées, doublons et fichiers spéciaux, puis prévalide avec l’image active. Il remplace atomiquement le lien, recrée seulement l’API et attend ses contrôles HTTP et SQL. Un échec restaure la version précédente. Une interruption détectée est réconciliée au prochain lancement avant de considérer un nouveau candidat. Les versions précédentes sont conservées. Cloudflare Access et la configuration de l’origine Web restent en place.
