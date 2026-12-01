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

Le connecteur cloudflared sur l’hôte atteint uniquement les listeners de boucle locale prévus. La cible plateforme est `https://simulation-lab.nathanda95.fr`. L’origine dédiée aux bundles reste à confirmer. Access protège chaque hôte et chaque chemin, avec validation du jeton par le tunnel ou l’origine. Aucun port entrant supplémentaire sur la box ; déploiement sans SSH entrant ni runner sur le serveur. [Configuration Tunnel](https://developers.cloudflare.com/tunnel/get-started/) · [Validation Access](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/application-token/).

## Première installation et contrôles

1. Relever `uname -m`, `free -h`, `df -h`, `ss -ltn`, les services Docker existants et la version Compose. Réserver un nom de projet et des ressources distinctes. Vérifier les flux sortants vers Cloudflare, GHCR et les services de sauvegarde.
2. En recette locale, valider le Compose de production, démarrer DB, sauvegarder avant toute migration d’une base existante, exécuter le job de migration unique, puis démarrer l’API et Nginx. Distinguer la liveness HTTP de la readiness DB/schéma et vérifier le trajet Nginx → API.
3. Créer le compte propriétaire via la CLI existante et stdin sur l’hôte. Garder les inscriptions publiques désactivées. Configurer l’origine HTTPS exacte et le cookie `__Host-` Secure sans Domain. Refuser les origines étrangères, contrôler les en-têtes proxy de confiance, maintenir les protections de propriété et le rate limit. Exclure les réponses privées du cache partagé.
4. Recetter l’authentification et la persistance après recréation, puis restaurer une sauvegarde dans une instance isolée. Autoriser la première exposition seulement après validation DEP-003, DEP-005 et accord explicite du Product Owner.
5. Avec DEP-004, suivre santé, digests actifs, migrations, état du registre, âge de la dernière sauvegarde, espace disque et historique. Vérifier rotation, alertes et reprise après reboot. Diagnostic de base avec `systemctl status`, `journalctl -u`, `docker compose ps` et l’historique de promotion, sans afficher l’environnement ou les jetons.

La mise en service technique peut être validée sur fixture en environnement isolé. Le catalogue officiel reste livré via SA-020 et ne se déduit pas de la fixture.
