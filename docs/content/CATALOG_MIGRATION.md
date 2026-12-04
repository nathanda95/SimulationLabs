# Transition vers le catalogue officiel

Ce plan concerne SA-020-C après validation du contrat et remise du catalogue. SA-020-A formalise le contrat. SA-020-A2 fournit le moteur et le canal, sans basculer le catalogue actif.

1. Garder `content/campaign.json` et les comptes jetables de la recette automatisée dans une instance et une base isolées. Préparer le catalogue officiel séparément avec `mode: "production"`. Sur la cible officielle, retirer l’exception `ALLOW_FIXTURE_ON_HTTPS` et monter le catalogue validé via `CATALOG_FILE`.
2. Inventorier en lecture seule comptes, progression, médailles, clés du registre, notes, musée et versions. Comparer les références d’activité aux IDs du document fictif exact qui était déployé. Ne jamais identifier des lignes à supprimer seulement sur un préfixe ou un titre. Établir une liste explicite par compte, catégorie et référence. Les notes et pièces privées demandent une décision de conservation distincte.
3. Conserver les comptes. Soumettre au Product Owner un aperçu chiffré du nettoyage de sa seule progression fictive et des récompenses qui en découlent. Identifier séparément tout usage fictif d’autres comptes. Préserver les données de ces comptes tant qu’une décision explicite n’a pas été prise. Aucun transfert automatique d’un ID fictif vers un ID officiel.
4. Valider le nouveau document via Zod en mode production et vérifier manuellement les règles de publication, les références de cours, assets, preuves, projets et versions. Tester les IDs inconnus, les cycles, les collisions, les 12/69/12 et une activité annoncée sur une instance isolée.
5. Avant tout nettoyage approuvé, arrêter ou suspendre les écritures, prendre une sauvegarde et vérifier une restauration sur une base isolée. Inclure les fichiers de catalogue, ressources et pointeurs de release nécessaires au retour arrière. Suivre la [procédure de sauvegarde](../deployment/BACKUP_RESTORE.md).
6. Exécuter le nettoyage ciblé en transaction, avec assertions sur les comptes et les lignes prévues. Recalculer les XP depuis le registre restant. Le script de SA-020-C doit proposer une simulation sans écriture et donner le même résultat à la réexécution. Réactiver les écritures après promotion et recette. En cas d’échec, revenir à la release, au catalogue et à la sauvegarde compatibles.
7. Pour les ajouts futurs, garder les IDs et publier un nouveau document versionné atomiquement. Le catalogue est lu au démarrage, sans insertion automatique des nœuds en base. La progression et le registre restent liés à leurs IDs historiques. Pour un renommage inévitable, préparer une correspondance versionnée avec contrôle préalable des collisions et migration transactionnelle de toutes les références et clés de récompense concernées. Ne pas fusionner deux historiques sans règle explicite.

Recette de SA-020-C sur clone restauré : connexion des comptes conservés, progression réelle et XP inchangés, historique privé intact selon le périmètre approuvé, nettoyage ciblé vérifié, deuxième exécution sans effet supplémentaire, catalogue officiel visible et retour arrière testé. Aucun basculement pendant SA-020-A.

## Recette et inventaire SA-020-C

Sur Ubuntu, **après autorisation pour l’accès en lecture seule**, reprendre le projet et les fichiers Compose réellement employés par le service. Conserver les sorties et les copies dans un répertoire privé (permissions 0700). Ne jamais afficher la configuration complète ou l’environnement des conteneurs. Les commandes suivantes supposent que le tableau Bash `prod` reprend la commande Compose de cette instance avec ses paramètres et le même projet.

```bash
umask 077
mkdir -p "$audit"
"${prod[@]}" images api web
"${prod[@]}" exec -T api node -e   'process.stdout.write(require("node:fs").readFileSync(process.env.CATALOG_PATH))'   > "$audit/catalog-installed.json"
sha256sum "$audit/catalog-installed.json" "$candidate/editorial/catalog.json"
jq -r '.version, .mode, (.worlds[], .experiments[], .bosses[], .quests[], .achievements[]?, .skills[]? | .id)'   "$audit/catalog-installed.json"
"${prod[@]}" exec -T db psql -X -U simulation_academy -d simulation_academy   -v installed="$(cat "$audit/catalog-installed.json")"   -v candidate="$(cat "$candidate/editorial/catalog.json")"   < tooling/content/catalog-inventory.sql > "$audit/inventory.txt"
```

Comparer aussi le digest du conteneur API et Web au journal d’état du déploiement plateforme. L’inventaire SQL est effectué dans une transaction `READ ONLY`. Les notes, pièces, versions et références d’artefacts sont comptées sans lire les textes, titres, courriels ni chemins d’artefacts. Les succès et compétences sont des projections des événements existants et le rapport compte leurs déblocages associés au catalogue installé. Examiner les références inconnues et les versions du musée dans un inventaire privé distinct si nécessaire. Une référence à une expérience fictive ne rend pas une note ou une création supprimable.

### Répétition et opération future

1. Relever les comptes concernés dans un registre privé. Laisser les autres comptes hors périmètre. Construire une liste explicite des nœuds fictifs à partir du catalogue réellement installé et la confronter aux IDs du candidat. Exclure tout ID commun ou inconnu. Ne créer aucune correspondance automatique.
2. Sur un clone restauré, comparer inventaire et aperçu transactionnel. Le script d’aperçu tente les suppressions ciblées dans la transaction puis se termine toujours par `ROLLBACK`.

   ```bash
   psql -X -v owner="$approved_owner_id"      -v approved_nodes="$(cat "$approved_nodes_json")"      -f tooling/content/catalog-reset-preview.sql
   ```

   Le fichier privé `approved_nodes_json` contient des objets `{ "id": "...", "kind": "world|experiment|boss|quest" }`. Les clés XP doivent correspondre à la fois au type, à l’identifiant et au compte ciblé. Le script ne modifie ni comptes, ni notes, ni créations et versions du musée. Réexécuter l’aperçu et comparer ses compteurs. En recette locale sur un dump synthétique restauré, l’aperçu répété ciblait 3 événements / 390 XP, 1 médaille et 3 progressions, sans supprimer les données privées et sans cibler l’autre compte. Aucune sauvegarde de production n’a été lue.
3. Après validation du périmètre et du plan, prévoir une fenêtre sans écritures et réaliser une sauvegarde restaurée en recette. Enregistrer les compteurs attendus, la release, le digest du catalogue et le pointeur actif. Préparer une transaction de production revue séparément avec assertions sur ces compteurs et sur la liste approuvée. Comparer les inventaires avant/après, préserver les historiques hors périmètre et confirmer que rejouer une suppression approuvée ne retire plus rien. Le fichier d’aperçu n’est pas une commande de production.
4. Promouvoir la plateforme compatible seule. Vérifier la santé, le catalogue fictif encore actif et la compatibilité des ateliers v1. Attendre la fin de la promotion automatique, puis relever le digest de l’API effective. Exécuter le validateur de release de cette image sur le candidat privé. L’ancien validateur rejette les nouvelles métadonnées strictes.
5. Avec autorisation explicite, publier l’artefact éditorial par le canal privé, enregistrer son digest et utiliser la [commande de promotion éditoriale](../deployment/PRODUCTION.md#activation-du-canal-éditorial). Pour la première activation, préparer avec l’opérateur un repli vers la configuration et le catalogue existants avant de changer le montage. Le verrou plateforme de l’installateur couvre les promotions ultérieures et la validation avec l’image active. Le ZIP candidat est une remise privée. Le payload OCI reste l’archive de la racine éditoriale validée.
6. Contrôler les comptes, les références privées, le total d’XP, le catalogue actif, l’accès au cours 01 et le verrouillage des annonces avant de rouvrir les écritures. En cas d’échec, remettre les montages et digests précédents. Si une transaction destructive a été validée, restaurer la sauvegarde correspondante pendant la fenêtre sans écritures et refaire les vérifications.

## Aperçu et renommages futurs (SA-030)

L’aperçu est une commande opérateur accessible depuis l’environnement Docker de déploiement. Elle ne modifie ni la base ni le pointeur actif. Elle valide le catalogue et les sources éditoriales avec l’API effective, puis affiche les identifiants ajoutés, retirés, les références persistantes et les statuts des leçons candidates.

- Sur un digest candidat déjà préparé, utiliser la commande habituelle `deploy-content.py` avec `--preview`. Elle met le candidat à disposition dans le stockage éditorial versionné pour réaliser la recette.
- Depuis la pile configurée, lire aussi le Markdown et les illustrations déclarées d’une expérience candidate avec la commande ci-dessous. Pour vérifier le rendu navigateur, utiliser une pile de recette à base jetable et faire pointer `EDITORIAL_ROOT` et `CONTENT_CATALOG_PATH` vers ce même candidat. Ne pas réutiliser le projet Compose de production pour la recette graphique.

```bash
"${prod[@]}" exec -T api node apps/api/dist/commands/catalog-plan.js \
  --candidate /var/lib/simulation-labs/content/sha256-DIGEST \
  --experience ID-EXPERIENCE
```

Dans un cas de renommage, produire un document JSON explicite `[{ "from": "ancien-id", "to": "nouvel-id" }]` dans un emplacement monté et approuvé. Ajouter `--mapping /chemin/dans/le/conteneur/map.json` à la commande pour mesurer l’impact. Une correspondance doit relier un ID retiré à un ID ajouté du même type. Une cible déjà référencée, un ID sans correspondance encore utilisé et un format de récompense inconnu bloquent l’opération. L’activation normale refuse aussi un retrait encore référencé.

Le passage en production d’un renommage requiert une validation distincte. Après recette sur une restauration, arrêter les écritures, vérifier la sauvegarde et exécuter `catalog-plan.js` avec `--mapping` et `--apply` dans un conteneur opérateur connecté à cette base. La transaction renomme les références et les clés de récompense sans modifier les montants. Les chemins Git historiques et digests d’artefacts sont conservés. Activer ensuite le candidat avec `deploy-content.py` et vérifier XP, carnet, musée et atelier avant de rouvrir les écritures. En cas d’échec après validation SQL, l’opérateur restaure ensemble la sauvegarde PostgreSQL et le pointeur précédent pendant la même fenêtre. Un retour du seul pointeur après une migration d’ID ne remet pas les données en correspondance.
