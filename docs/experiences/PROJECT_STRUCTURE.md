# Organisation des expériences

Le dépôt unique contient la plateforme (`apps/`, `packages/`), le contenu (`content/`, cible `worlds/`) et les projets personnels (`experiences/`). Conserver les dossiers actuels. Cible proposée pour les ajouts : `templates/cpp-raylib/` pour le template et une démo neutre distincte, `tooling/simulation/` pour le validateur et la découverte, `infrastructure/production/` pour Compose et les services de production. `infra/docker/` conserve les Dockerfiles locaux.

Chemin conventionnel `experiences/<worldId>/<id>/simulation.json` pour expérience ou boss. Les IDs suivent le schéma du catalogue (slug ASCII minuscule) et le monde doit correspondre. La démo technique est découverte séparément sous le template et ne sera pas un nœud du cursus. En l’absence du catalogue officiel, un draft peut être validé structurellement ; un projet personnel ready ne peut être publié avec une association absente ou incompatible du catalogue cible. Aucun ID canonique ne doit être inventé à partir de la fixture.

## Conventions de développement

Copier le template, choisir les IDs du catalogue, renseigner un manifeste draft, documenter le build et lancer les presets natif et/ou Web depuis WSL. Une racine CMake peut contenir un fichier, plusieurs bibliothèques et sous-projets, `src/`, `include/`, `cmake/`, `tests/` et les textures, shaders, polices ou sons nécessaires. Ni nombre de fichiers ni profondeur arbitraire ; budgets de ressources documentés séparément. Passer en ready après vérification des cibles et avec accord du propriétaire. La découverte de la CI et le futur registre évitent toute modification manuelle des workflows et de React par projet.

## Créer et valider un projet

Depuis la racine du dépôt, avec des IDs choisis dans le catalogue et un dossier de destination neuf (`world_id` et `project_id` sont à renseigner) :

```bash
mkdir -p "experiences/$world_id"
mkdir "experiences/$world_id/$project_id" &&
  tar -C templates/cpp-raylib --exclude=./build --exclude=./dist -cf - . |
  tar -C "experiences/$world_id/$project_id" -xf -
```

La copie exclut les répertoires générés. Modifier `worldId`, `id` et `name` dans le manifeste copié. Garder `status: "draft"` pendant le développement. Le manifeste décrit les chemins et la cible CMake ; mettre ces valeurs à jour si le projet change sa structure.

- `pnpm simulation:validate` vérifie les projets sous `experiences/`, leur placement, l’unicité et les chemins déclarés.
- `pnpm simulation:validate --demo` valide séparément le template.
- `pnpm simulation:validate --catalog chemin/vers/catalogue.json` valide avec le catalogue complet de production, requis pour rattacher un projet `ready`.

Les projets personnels peuvent être natifs seulement. La [recette du template](../../templates/cpp-raylib/README.md) fournit les commandes GCC et Emscripten. Le validateur lit les manifestes et le système de fichiers. Le build s’exécute séparément depuis le projet.
