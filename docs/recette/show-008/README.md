# SHOW-008 — Recette de l’étude de cas

Ouvrir l’[aperçu FR](http://127.0.0.1:4188/etude-de-cas/) ou [EN](http://127.0.0.1:4188/en/case-study/). L’aperçu peut être relancé avec `pnpm --filter @simulation-academy/showcase build` puis `pnpm --filter @simulation-academy/showcase preview`.

| Langue | Page à 1440 px | Page à 390 px | Architecture à 1440 px | Architecture à 390 px |
| --- | --- | --- | --- | --- |
| FR | [Capture](page-fr-1440.png) | [Capture](page-fr-390.png) | [Diagramme](architecture-fr-1440.png) | [Diagramme](architecture-fr-390.png) |
| EN | [Capture](page-en-1440.png) | [Capture](page-en-390.png) | [Diagramme](architecture-en-1440.png) | [Diagramme](architecture-en-390.png) |

Vérifier le lien d’évitement, les quatre entrées du sommaire, le basculement de langue sur une ancre et le lien vers la démo. Les flèches sont décoratives. Chaque flux conserve l’ordre et la description de ses étapes en HTML. Les quatre décisions s’ouvrent avec Entrée ou Espace et présentent problème, contraintes, décision, mise en œuvre, bénéfices et compromis.

## Preuves et sources

- Monorepo et frontières d’exécution vérifiés dans les ADR 0004 et 0008 et dans le code des applications.
- Identification d’un projet, correspondance au catalogue et compilation native/Web vérifiées dans `tooling/simulation/projects.mjs`, le contrat de compilation et le workflow simulations.
- Les quatre chaînes sont rattachées à leurs workflows réels. Le registre versionné et le déploiement sortant sont documentés par les ADR 0006 et 0007. Les validations de progression pointent vers les routes de l’API.
- Les onze cibles distantes distinctes ont répondu au commit épinglé `d786cf4`. La recette Chromium FR/EN a couvert 1440, 390 et 320 px, les huit flux, les quatre décisions, le clavier, les ancres et l’absence de requête privée. La construction de l’image et le smoke Docker passent.
