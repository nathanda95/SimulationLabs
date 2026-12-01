# Template C++20 et démonstration Raylib

Cette démonstration technique charge une couleur depuis `assets/palette/accent.txt` et dessine un disque. Elle reste hors du cursus et du catalogue.

## Prérequis WSL Ubuntu 24.04

Base de recette : CMake 3.28.3, GCC/G++ 13.3.0 (presets utilisant gcc-13/g++-13), Raylib 5.5 épinglé par commit et Emscripten 3.1.74. Le premier build récupère Raylib via Git. Pour le lancement natif, utiliser WSLg ou une session graphique Linux.

```bash
sudo apt install git make cmake gcc-13 g++-13 libgl1-mesa-dev libx11-dev libxrandr-dev libxi-dev libxcursor-dev libxinerama-dev
```

Pour la cible Web, installer le SDK dans un répertoire extérieur au dépôt. Dans un terminal qui n’utilise pas encore le SDK :

```bash
git clone --branch 3.1.74 --depth 1 https://github.com/emscripten-core/emsdk.git ~/emsdk-3.1.74
~/emsdk-3.1.74/emsdk install 3.1.74
~/emsdk-3.1.74/emsdk activate 3.1.74
source ~/emsdk-3.1.74/emsdk_env.sh
```

## Compiler et vérifier

Depuis la racine du dépôt, après installation des dépendances pnpm :

```bash
pnpm simulation:validate --demo
cd templates/cpp-raylib
cmake --preset native
cmake --build --preset native --parallel
(cd build/native && ./simulation)
```

La fenêtre affiche un disque cyan et « Ressource chargee ». Fermer la fenêtre avant la suite. Exécuter le binaire depuis `build/native`, où CMake a copié les ressources.

```bash
cmake --preset web
cmake --build --preset web --parallel
python3 -m http.server 8088 --bind 127.0.0.1 --directory dist/web
```

Ouvrir [la démo Web locale](http://127.0.0.1:8088/). Le Canvas doit afficher le même disque cyan. Dans l’onglet Réseau, vérifier le chargement de `index.wasm` et `index.data` avec HTTP 200 et le MIME `application/wasm` pour le WASM. Le bundle inclut aussi `index.html` et `index.js`. Arrêter le serveur avec Ctrl+C.

Pour créer un projet, voir [l’organisation des expériences](../../docs/experiences/PROJECT_STRUCTURE.md).
