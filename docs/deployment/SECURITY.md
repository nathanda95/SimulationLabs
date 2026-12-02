# Recette de sécurité de production

La recette DEP-005 porte sur la plateforme et les simulations du propriétaire. Les ports `18080` et `18081` sont confirmés libres sur le serveur Ubuntu par le Product Owner.

| Hôte public | Origine locale du tunnel | Condition |
|---|---|---|
| `simulation-lab.nathanda95.fr` | `http://127.0.0.1:18080` | Access propriétaire sur tous les chemins, puis session applicative sur les routes privées |
| `simulations.nathanda95.fr` | `http://127.0.0.1:18081` | Access propriétaire sur tous les chemins, puis capacité applicative temporaire par version |

## Préparer Cloudflare Access

1. Créer deux applications Access de type Self-hosted couvrant chacune un hôte entier. Choisir le fournisseur d’identité avec le propriétaire. Autoriser uniquement son identité vérifiée et garder le refus par défaut. Exclure les politiques Bypass ou les entrées de portée plus large.
2. Préparer les deux routes dans le tunnel, chacune avec **Protect with Access**, le nom de l’équipe et l’AUD de l’application correspondante. Sur un tunnel géré localement, renseigner [le modèle](../../infrastructure/production/cloudflared.example.yml) sur le serveur et vérifier les règles avec `cloudflared tunnel ingress validate`. Sur un tunnel géré à distance, appliquer l’équivalent dans le tableau de bord. Le modèle a une règle finale 404 pour les noms non prévus. [Paramètres Access côté Tunnel](https://developers.cloudflare.com/tunnel/reference/origin-parameters/#access-settings) · [Configuration des tunnels gérés localement](https://developers.cloudflare.com/tunnel/features/locally-managed-tunnels/configuration-file/).
3. Configurer le contournement du cache partagé sur l’API privée et les URLs des bundles. Configurer HTTPS à l’edge. Conserver les identifiants du tunnel sur l’hôte et restreindre les droits d’accès. Les routes et la publication DNS attendent l’autorisation de mise en service ; une recette de préproduction séparée et approuvée peut précéder cette étape.
4. Confirmer que le tunnel est le seul accès réseau externe à ces listeners. Vérifier `ss -ltn` et la configuration pare-feu en lecture seule. PostgreSQL et l’API restent sans port publié. La suite s’exécute sans modifier les autres applications du serveur.

## Recette sur l’origine locale

Lancer la pile Compose isolée avec la fixture et les deux origines de boucle locale. Exécuter le parcours Playwright de la plateforme puis [le contrôle Chromium des simulations](../experiences/PUBLICATION.md#recette-sur-un-layout-oci-local). Examiner les ports Docker et le réseau DB interne. La page plateforme doit renvoyer `frame-ancestors 'none'` et borner `frame-src` à l’origine d’assets configurée. L’origine d’assets ne sert aucune API applicative ; les URLs hors registre et les capacités invalides sont refusées.

Dans la recette d’intégration PostgreSQL, vérifier le cookie sécurisé `__Host-sa_session` (Secure, HttpOnly, SameSite et sans Domain), le refus d’une origine tierce, l’expiration, la révocation par logout et l’isolation des comptes. La fixture HTTP utilise l’exception de boucle locale de DEP-001. Le proxy ignore les en-têtes de transfert fournis et ne transmet ni le JWT Access vers Fastify ni les cookies de session vers l’origine d’assets. Les journaux d’accès de la plateforme n’enregistrent ni l’URL ni la requête ; les journaux Nginx de l’origine d’assets sont désactivés pour éviter les capacités dans les logs.

## Matrice à exécuter derrière Access

| Client | Plateforme | API privée | Bundle |
|---|---|---|---|
| Navigateur neuf sans session Access | Authentification Access, sans contenu de la plateforme | Authentification Access ou refus | Authentification Access ou refus |
| Identité autre que le propriétaire | Refus | Refus | Refus |
| Propriétaire Access, sans session Academy | QG visible avec invitation à se connecter | 401 | Une capacité est requise |
| Propriétaire Access et Academy | QG et données privées | Succès dans son périmètre | WASM et données dans l’iframe après connexion Access sur les deux origines |
| Propriétaire après logout Academy | QG avec invitation à se connecter | 401 avec l’ancien cookie | Plus de nouvelle capacité ; une capacité déjà émise expire au plus tard après dix minutes |
| Identité Access révoquée | Refus après révocation des sessions Access | Refus | Refus même avec une capacité encore valide |

Consigner les résultats et le refus attendu pour une session de la mauvaise application, sans copier de cookies, de JWT, d’URL de capacité ou de mots de passe dans le rapport. Confirmer le registre privé et un vrai pull GHCR avant ouverture.

## Revue de la chaîne de livraison

- Vérifier les références d’actions épinglées par SHA, `contents: read`, `persist-credentials: false`, et l’absence de secrets dans les jobs de build. La publication OCI a `packages: write` seulement dans le job de publication du dépôt officiel sur main, et ferme la session ORAS après usage.
- Vérifier dans GHCR que les packages restent privés, que le serveur utilise un identifiant dédié en lecture avec accès aux seuls packages requis et que les jetons inutilisés sont révoqués. Tester la lecture et confirmer que l’autorisation du serveur ne permet pas l’écriture. L’accès Docker au serveur est réservé à des opérateurs de confiance.
- Contrôler que les fichiers d’environnement sont exclus du contexte de build, puis vérifier les métadonnées des images et les journaux avec une sentinelle fictive. Les chemins sensibles et les secrets restent exclus des rapports.
- Vérifier les couches OCI, le digest approuvé, les références et les archives avec les tests existants. Un exécutable de simulation reste hors de l’image serveur. Les sorties Web ne sont lancées que dans l’origine réservée aux bundles.
