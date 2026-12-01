# Contrat de build des simulations

Spécification v1 proposée pour le schéma strict de DEP-006. Les champs inconnus sont refusés ; toute évolution incompatible augmente `schemaVersion`.

| Champ | Contrat proposé |
|---|---|
| `schemaVersion` | entier exactement 1 |
| `id`, `worldId`, `name` | IDs du catalogue et libellé non vide ; unicité globale de l’ID |
| `language`, `framework` | `cpp`, `raylib` pour le template et valeurs explicitement prises en charge |
| `status` | `draft`, `ready`, `archived` |
| `build.system`, `build.sourceDir`, `build.target` | `cmake`, chemin relatif, nom de cible validé et passé comme argument |
| `build.native`, `build.web` | booléens ; au moins une cible activée pour un projet ready |
| `build.outputDir`, `build.entrypoint` | obligatoires pour Web ; sortie relative à la racine projet, point d’entrée HTML relatif à la sortie |
| `assets` | liste de chemins relatifs à la racine, fichiers ou dossiers, avec conservation de leurs sous-chemins |
| `sharedDependencies` | liste d’IDs d’outils ou dépendances d’un inventaire partagé versionné |

Interdire chemins absolus, antislash, segments parent, octets nuls, désignation de volume et liaisons (symlinks ou hardlinks) qui contournent les bornes. `.` autorisé uniquement pour `sourceDir`. Contrôler les chemins physiques et les collisions lors de la découverte, du staging et de l’installation ; refuser les types de fichiers spéciaux. Vérifier séparément schéma, unicité/chemin et compatibilité catalogue. Aucun champ de commande libre.

Presets et toolchains séparés. Native : GCC ou Clang, C++20, CMake, Raylib et tests CTest si fournis. Web : Emscripten épinglé, boucle coopérative, Canvas/WebGL, emballage du HTML/JS/WASM et de tous les assets générés (.data et autres fichiers si requis). Épingler aussi CMake, compilateur, Raylib et dépendances ; documenter les versions exactes au ticket. Valider lancement HTTP, chemins relatifs, erreurs de chargement et rendu en iframe. Projet natif seul autorisé ; aucun lecteur Web n’en sera proposé. Les dépendances natives et les boucles bloquantes peuvent nécessiter un portage. Web initial mono-thread ; COOP/COEP, workers et CORS font l’objet d’une recette distincte avant ajout. [Contraintes pthreads Emscripten](https://emscripten.org/docs/porting/pthreads.html).

Le schéma v1 est exporté par `@simulation-academy/content-schema/simulation`. Le validateur local vérifie structure, cible déclarée au format attendu, chemins et rattachement au catalogue, sans lancer CMake. Les références à l’inventaire des dépendances partagées sont validées syntaxiquement ici ; leur résolution et la sélection de matrice relèvent de DEP-007. La validation exhaustive du contenu d’un bundle publié relève de DEP-008.
