# SHOW-001 — Recette locale de la vitrine

| Vue | Hero | Page complète |
| --- | --- | --- |
| 1440 × 900 | [Capture](hero-1440.png) | [Capture](page-1440.png) |
| 390 × 844 | [Capture](hero-390.png) | [Capture](page-390.png) |

Démarrer `pnpm --filter @simulation-academy/showcase dev` puis ouvrir `http://127.0.0.1:5188/`. Pour recetter les artefacts compilés, lancer `pnpm --filter @simulation-academy/showcase build` puis `pnpm --filter @simulation-academy/showcase preview` et ouvrir `http://127.0.0.1:4188/`. Le build se trouve dans `apps/showcase/dist/`.

Au clavier, tester le lien d’évitement, les liens de section, l’accès direct à `/#technologie` et le lien GitHub. Vérifier la lisibilité à 390 px, les images après défilement et l’affichage en mouvement réduit. Le chapitre démo indique son état de préparation. L’ouverture du parcours interactif relève de SHOW-002.

## Provenance

- Le portrait du monde 07 et le fond galactique sont importés depuis la collection VIS de `apps/web/public/visual/`. Voir le [registre des ressources](../../visual/ASSET_LICENSES.md).
- Les deux captures produit proviennent de la [carte VIS-002](../vis-002/carte-complete.png) et du [pilote du monde 01](../vis-002-systeme01/systeme.png). Elles montrent l’application et ses états de recette. Les exports WebP sont recadrés à 1100 × 680 et totalisent environ 118 ko. La revue visuelle des exports a vérifié l’absence d’identité de compte, de carnet ou de donnée personnelle.
- Le cursus cible est documenté dans le [PDD](../../PDD.md). La première publication et la recette à six cours sont décrites dans le [suivi éditorial](../../STATUS.md#catalogue-officiel-110--monde-01-complet). Le texte présente ces jalons datés.
- L’auteur est présenté sous son identifiant GitHub public. Le lien sortant cible le dépôt officiel.

## Contrôle du build

Chromium a vérifié le parcours à 1440 × 900, 390 × 844 et 320 × 700. Liens, focus, ancre directe, mouvement réduit, décodage des images et largeur ont été contrôlés. Les requêtes automatisées sont restées sur l’origine locale. Le portrait choisi était de 58 ko en mobile et de 138 ko sur ordinateur. Le build contient 18 fichiers. Le contrôle par motifs n’a trouvé aucune URL d’origine privée, chaîne de connexion PostgreSQL ni route privée ciblée. La vérification de mise en ligne et du contenu publiable appartient à SHOW-004.
