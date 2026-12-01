# Sauvegarde et restauration

Runbook cible de DEP-003. Décider avec le Product Owner de la destination externe, du RPO (perte maximale), du RTO (durée maximale), du chiffrement et de la rotation.

## Sauvegarde

1. Obtenir un point cohérent entre PostgreSQL, le registre et les versions référencées. Suspendre les mutations et la rétention pendant la capture si aucun mécanisme de snapshot coordonné n’est disponible.
2. Exporter PostgreSQL avec `pg_dump` au format custom et inventorier la version DB, les migrations et digests plateforme. Inclure registre, références immuables du musée et bundles ou leur inventaire de récupération vérifiée dans GHCR. Une version référencée exige une copie durable si la récupération est incertaine.
3. Calculer et enregistrer les checksums, chiffrer avant transfert externe, vérifier réception et lisibilité. Conserver les clés séparément. Traiter les données utilisateur et les tables d’authentification comme sensibles, exclure `.env`, identifiants opérationnels et jetons, y compris des rapports. Garder une sauvegarde préalable à chaque migration de production. Faire échouer le job si un contrôle échoue ; signaler sauvegarde absente ou trop ancienne.
4. Appliquer la rotation configurable seulement après vérification d’une copie utilisable. Garder les versions protégées tant qu’un musée ou une sauvegarde conservée les référence.

## Restauration

Utiliser un projet Compose, un volume DB et un stockage sim distincts, sans accès public. Vérifier la copie et ses checksums, restaurer avec `pg_restore` dans une base vierge compatible, puis reconstruire le stockage et le registre à partir de la copie ou des digests vérifiés. Démarrer les images compatibles, vérifier le schéma, se connecter, relire progression, carnet et musée, ouvrir une simulation historique et mesurer la durée/perte. Une restauration réelle nécessite un arrêt des mises à jour et l’accord sur le point de retour. Répéter la recette et conserver les résultats sans données sensibles.

## Commandes DEP-003

Prérequis sur l’hôte Ubuntu : Docker Compose, Python 3.11+ et GnuPG. La destination est un répertoire dédié au projet, sur un support externe ou un montage hors serveur déjà vérifié. Utiliser un chemin absolu dans `SIMULATION_STORAGE`. Garder la phrase secrète dans un fichier de mode `0600` hors de la destination et du dépôt. Sa perte empêche la restauration. Le répertoire temporaire (`TMPDIR`) contient brièvement un export en clair dans un dossier privé ; utiliser un disque local chiffré disposant d’espace suffisant. Les journaux, fichiers d’environnement et mots de passe d’administration sont exclus. Les données applicatives, y compris les empreintes des identifiants, sont chiffrées.

### Sauvegarde et avant migration

En fenêtre de maintenance, confirmer le montage et suspendre les accès, les écritures directes et toute migration concurrente. Seul PostgreSQL doit rester démarré. L’installateur OCI et la capture utilisent le même verrou pendant la copie.

```bash
prod() {
  docker compose --env-file "$env_file" \
    -f infrastructure/production/compose.yml -p "$project" "$@"
}
prod stop web api
python3 infrastructure/production/backup.py backup \
  --project "$project" --env-file "$env_file" --storage "$simulation_dir" \
  --destination "$offsite_dir" --key-file "$key_file" --keep 7
```

La commande affiche l’archive seulement après vérification de la copie externe. Une erreur renvoie un code non nul et empêche la rotation. Le nombre de copies à conserver est configurable. Utiliser un répertoire externe dédié par projet et conserver les sauvegardes de migration à garder plus longtemps dans un répertoire distinct. Conserver séparément le SHA de la release, ses digests d’images et la configuration de déploiement. L’archive enregistre la version PostgreSQL, le nombre de migrations et les références historiques. Autoriser la migration seulement après ce succès. L’enchaînement automatique relève de DEP-002.

### Restauration en instance isolée

Configurer un autre nom de projet, un fichier d’environnement de recette, des ports libres et un stockage neuf. La base doit être vierge, de même version majeure, et les services `migrate`, `api` et `web` doivent être arrêtés. Pointer la fonction `prod` sur ce projet.

```bash
prod up -d --wait db
python3 infrastructure/production/backup.py restore \
  --project "$project" --env-file "$env_file" --storage "$simulation_dir" \
  --archive "$backup_archive" --key-file "$key_file"
prod up --wait
```

Vérifier que la pile devient saine, que le compte retrouve progression, notes et pièces, et que les versions historiques restent lisibles. Un bundle historique du musée est référencé sous `simulation:<id>:<sha-complet>:sha256:<digest>`. La restauration vérifie ces références face au registre et copie tous les bundles installés. Les pièces MVP dont `artifact_ref` est vide restent prises en charge.

Un échec de déchiffrement ou de checksum intervient avant l’écriture de la base. La restauration SQL est transactionnelle. Après une interruption entre le commit SQL et la pose atomique du stockage, conserver l’archive et repartir sur un autre projet vierge. Garder la pile arrêtée tant que la procédure et la recette n’ont pas réussi. En production, vérifier les sessions et droits restaurés avant de rétablir les accès. Mesurer la durée jusqu’au retour de la pile et comparer l’horodatage de la sauvegarde à la dernière écriture attendue. La destination réelle, les fréquences et les objectifs RPO/RTO restent à confirmer par le Product Owner.
