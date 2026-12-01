# Sauvegarde et restauration

Runbook cible de DEP-003. Décider avec le Product Owner de la destination externe, du RPO (perte maximale), du RTO (durée maximale), du chiffrement et de la rotation.

## Sauvegarde

1. Obtenir un point cohérent entre PostgreSQL, le registre et les versions référencées. Suspendre les mutations et la rétention pendant la capture si aucun mécanisme de snapshot coordonné n’est disponible.
2. Exporter PostgreSQL avec `pg_dump` au format custom et inventorier la version DB, les migrations et digests plateforme. Inclure registre, références immuables du musée et bundles ou leur inventaire de récupération vérifiée dans GHCR. Une version référencée exige une copie durable si la récupération est incertaine.
3. Calculer et enregistrer les checksums, chiffrer avant transfert externe, vérifier réception et lisibilité. Conserver les clés séparément. Traiter les données utilisateur et les tables d’authentification comme sensibles, exclure `.env`, identifiants opérationnels et jetons, y compris des rapports. Garder une sauvegarde préalable à chaque migration de production. Faire échouer le job si un contrôle échoue ; signaler sauvegarde absente ou trop ancienne.
4. Appliquer la rotation configurable seulement après vérification d’une copie utilisable. Garder les versions protégées tant qu’un musée ou une sauvegarde conservée les référence.

## Restauration

Utiliser un projet Compose, un volume DB et un stockage sim distincts, sans accès public. Vérifier la copie et ses checksums, restaurer avec `pg_restore` dans une base vierge compatible, puis reconstruire le stockage et le registre à partir de la copie ou des digests vérifiés. Démarrer les images compatibles, vérifier le schéma, se connecter, relire progression, carnet et musée, ouvrir une simulation historique et mesurer la durée/perte. Une restauration réelle nécessite un arrêt des mises à jour et l’accord sur le point de retour. Répéter la recette et conserver les résultats sans données sensibles.
