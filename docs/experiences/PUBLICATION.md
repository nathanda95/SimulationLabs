# Publication et registre des simulations

DEP-008 publiera des bundles OCI privés dans GHCR. Les rapports et artefacts CI facilitent le transfert au job de promotion ; GHCR conserve les versions validées. Le serveur lit chaque package par digest approuvé. Les builds natifs peuvent être conservés pour consultation technique, sans exécution en production ni entrée navigateur.

## Identité et contrat de lecture

Version immuable identifiée par ID de nœud, SHA Git complet et digest OCI. Une même paire ID/SHA ne peut être réassignée à un digest différent sans arbitrage explicite ; replays du même digest idempotents. Le descripteur comprend version de schéma, monde, date de publication UTC, provenance, métadonnées toolchain, index des fichiers avec tailles et hashes, entrée Web si disponible et état de disponibilité côté installation. Pointeur `latest` par simulation, mis à jour seulement après validation. Les états du journal de build sont distincts des états de disponibilité.

Contrat privé v1 proposé : liste et détail par ID de catalogue, versions par SHA/digest, URL de lancement autorisée et métadonnées. Résultats possibles : disponible, aucune version Web, indisponible. Aucune fuite de chemins disque, jetons ou détails CI sensibles. L’API authentifiée consomme le registre et contrôle l’accès ; React peut découvrir les versions sans rebuild. Les statuts fonctionnels de SA-029 proviennent d’un contrat de lecture distinct ou d’une projection compatible.

## Installation et conservation

Sur `/opt/simulation-labs/data/simulations`, écrire dans un staging du même système de fichiers sous verrou. Vérifier identité, provenance et digest du package, vérifier chemins et types de fichiers avant extraction, puis tailles/checksums, ressources et entrée. Renommer atomiquement la version dans son emplacement immuable. Publier le registre par remplacement atomique après vérification que l’URL fonctionne. Après interruption, réconcilier staging et versions orphelines ; la lecture continue d’utiliser le dernier registre publié. Un rollback repointe sur un digest validé déjà installé ou réinstallé. Le serveur n’exécute pas le C++ ni le JavaScript des bundles.

Paramétrer la rétention locale et GHCR ; protéger le dernier bon, les versions référencées par musée et sauvegardes, et les candidats en cours. Avant SA-024, éviter toute purge automatique de versions historiques tant que le relevé des références n’est pas garanti. Après SA-024, stocker une référence immuable et durable par version du musée. La suppression ou l’archivage des sources arrête les mises à jour automatiques, sans effacer l’historique.
