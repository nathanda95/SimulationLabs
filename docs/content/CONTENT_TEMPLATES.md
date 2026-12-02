# Gabarits de remise

Tous les exemples sont fictifs. L’assemblage [catalogue de recette](templates/catalog.fixture.json) réunit les fragments suivants. Les fragments sont à insérer dans leur collection et ne sont pas des documents autonomes pour le chargeur.

| Élément | Fichier | Destination actuelle |
| --- | --- | --- |
| Monde | [world.json](templates/world.json) | `worlds[]` |
| Expérience | [experiment.json](templates/experiment.json) | `experiments[]` |
| Cours JSON | [course-v1.json](templates/course-v1.json) | `experiments[].workshop` |
| Boss | [boss.json](templates/boss.json) | `bosses[]` |
| Quête | [quest.json](templates/quest.json) | `quests[]` |
| Succès | [achievement.json](templates/achievement.json) | `achievements[]` |
| Compétence | [skill.json](templates/skill.json) | `skills[]` |
| Projet C++ | [simulation.json](templates/simulation.json) | Dossier de projet avec sources, assets et configuration CMake |
| Cours Markdown | [course.md](templates/course.md) | Source de rédaction Markdown |
| Métadonnées de cours | [course-editorial.json](templates/course-editorial.json) | Métadonnée à placer dans le dossier du cours, distincte du JSON v1 |
| Métadonnées de monde | [world-editorial.json](templates/world-editorial.json) | Dossier éditorial du monde |

Le manifeste C++ reprend celui du [template Raylib complet](../../templates/cpp-raylib/). La copie JSON seule n’est pas un projet compilable. Pour un projet officiel, utiliser les IDs du catalogue, le dossier `experiences/<worldId>/<id>/` et les règles de [structure et publication](../experiences/PROJECT_STRUCTURE.md). L’état technique du projet est indépendant de la publication du cours. Les champs de build sont documentés dans le [contrat C++/WASM](../experiences/BUILD_CONTRACT.md).

La [fixture éditoriale exécutable](../../content/editorial-fixture/) contient le cours complet de recette, les ressources et les quatre états de publication.

Pour l’assistant de rédaction, [schéma JSON des expériences](templates/experience-editorial.schema.json) et [schéma JSON des mondes](templates/world-editorial.schema.json). Le validateur runtime applique en plus les références croisées, les fichiers obligatoires selon publication et les vérifications du système de fichiers.

Renseigner `hints` dans le gabarit `course-editorial.json`, avec une chaîne non vide par étape de révélation. Les releases officielles excluent tout champ `workshop` du catalogue structurel.
