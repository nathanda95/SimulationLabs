# SHOW-004 — Recette isolée

- [Showcase servi par le conteneur](showcase.png)
- [Page introuvable du conteneur](introuvable.png)
- [Procédure d’exploitation et de promotion](../../deployment/SHOWCASE.md)

## Vérifications exécutées

| Contrôle | Résultat observé |
| --- | --- |
| Image Showcase | Build Docker isolé et vérification des fichiers servis, des six illustrations et du seul WASM autorisé. |
| Artefacts refusés | Sourcemap fictive, origine privée injectée dans un JavaScript et WASM avec digest altéré rejetés. |
| Exposition locale | Pages et santé accessibles en boucle locale. Routes API, administration, simulations privées et fichiers hors périmètre en 404. Type MIME WebAssembly correct. |
| Conteneur | UID 101, racine en lecture seule, aucun montage privé ni secret applicatif, réseau dédié sans masquerading. Une fixture HTTP saine sur un autre bridge est restée inaccessible depuis le conteneur Showcase. |
| Navigateur | Vitrine, étude de cas, rendu KaTeX et balise WASM sous CSP. Aucune requête vers une API ou origine privée sur le parcours. |
| Promotion | Registre Docker jetable en boucle locale. Deux digests sains promus. Un troisième, volontairement non sain, a déclenché la restauration automatique du dernier digest sain. Le retour par commande vers le premier digest a également réussi. |
| Filtres CI | Changements limités à Showcase, à l’Académie et aux dépendances partagées testés. Validation syntaxique des deux workflows avec actionlint. |

La recette a utilisé des ports temporaires distincts du port de production validé **18082**. Le canal GHCR hébergé et son accès en lecture côté Ubuntu seront contrôlés après la première publication autorisée. Aucune route Cloudflare ni installation de production n’a été modifiée.
