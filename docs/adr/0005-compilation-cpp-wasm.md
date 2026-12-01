# ADR-0005 — Deux cibles de compilation C++

Statut : accepté le 1er décembre 2026 · DEP-006 et DEP-007.

Retenir C++20, CMake et Raylib pour le template, GCC ou Clang pour Linux et Emscripten pour Web, en toolchains épinglées. Les builds sont indépendants, avec native-only autorisé. Le manifeste décrit des données validées et des cibles ; CMake et les tests restent du code exécuté uniquement dans la recette locale ou dans le job de build isolé. Le Web initial est mono-thread, compatible iframe, avec bundle complet. L’actuelle démo Canvas reste utilisable. Compromis : les ports navigateur requièrent parfois des adaptations explicites. Voir [contrat](../experiences/BUILD_CONTRACT.md).
