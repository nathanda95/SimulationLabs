# Recette C++ de l’atelier

Deux scènes techniques fictives. Phare chromatique sert à tester la sélection Démo du cours. Marée de rubans sert à tester Ma simulation. Les scènes partagent une source C++/Raylib et se compilent en deux exécutables distincts. Aucune scène ne représente le cours d’essaim de particules.

Depuis ce dossier, avec Emscripten 3.1.74 activé :

```bash
cmake --preset web
cmake --build --preset web --parallel
python3 -m http.server 18743 --bind 127.0.0.1 --directory dist
```

Ouvrir `http://127.0.0.1:18743/phare/` ou `http://127.0.0.1:18743/rubans/`. Cliquer dans le lecteur et utiliser Espace pour mettre en pause ou reprendre, Haut et Bas pour modifier la vitesse, et R pour réinitialiser.

Pour la compilation native avec GCC 13 et les dépendances Raylib :

```bash
cmake --preset native
cmake --build --preset native --parallel
```

Pour la recette de l’atelier, prévoir deux versions de registre distinctes. La première doit être épinglée à un SHA dans la configuration de recette de la démo. La seconde doit être associée au compte de recette via le fichier serveur de l’atelier. Voir [Publication et registre des simulations](../../../docs/experiences/PUBLICATION.md). Les sorties de compilation restent dans `dist/`.
