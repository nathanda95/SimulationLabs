# Capacités observées et limites

| Besoin | Disponible avec le moteur éditorial | Limite |
| --- | --- | --- |
| Cours Markdown | Titres, paragraphes, listes, tâches non interactives, liens, emphase, citations, séparateurs, tableaux GFM, sommaire | HTML brut refusé, MDX absent |
| Code et mathématiques | Blocs et code inline, coloration C++, copie, LaTeX inline et bloc | La copie dépend du navigateur et d’un contexte sécurisé |
| Illustrations | Ressources raster déclarées, texte alternatif, légende numérotée, ouverture agrandie | Pas de SVG ni d’images distantes |
| Pédagogie | Neuf encadrés, cahier des charges, étapes, défis, indices et checklists existants | Validation humaine des critères |
| Publication | États éditoriaux séparés des progrès, accès vérifié côté API | L’atelier archivé est fermé. L’historique de progression est consultable |
| Monde et ressources | Métadonnées de monde et références validées | Les coordonnées, visuels de monde et ressources autres que les illustrations ne sont pas projetés dans l’interface |
| Démonstrations | État lu depuis le registre ou déclaré en préparation | Le lancement embarqué relève de SA-026 |
| Catalogue v1 | Chargeur JSON, contrôle Zod et 12/69/12 en production | Le corpus officiel et la migration arrivent en SA-020-C |

Le rendu utilise `react-markdown` comme le carnet. `remark-gfm` ajoute les tableaux et tâches, `remark-math` identifie les formules, KaTeX rend les formules avec les polices locales et `rehype-highlight` produit des nœuds de coloration. Le validateur API utilise `remark-parse` pour identifier les images et refuser le HTML brut. Le rendu conserve en plus son propre filtrage HTML et URL.

Sources : [atelier](../../apps/web/src/workshop/lesson.tsx), [validateur](../../apps/api/src/content/editorial.ts), [registre](../experiences/PUBLICATION.md).

Les cours éditoriaux révèlent progressivement les indices de `metadata.json#/hints`. Les checklists restent dans le catalogue structurel et les anciens ateliers gardent leur source `workshop.hints`.
