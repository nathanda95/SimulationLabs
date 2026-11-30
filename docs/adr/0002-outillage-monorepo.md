# ADR-0002 — Outillage du monorepo

SA-001 · 30 novembre 2026 · décision soumise à validation.

- Node.js 22.23.5 et pnpm 10.34.9 sont fixés dans `.nvmrc` et `package.json`. Le lockfile pnpm verrouille la résolution des dépendances. La CI utilise les mêmes versions que le démarrage local documenté.
- Les applications et packages sont des modules ESM privés. TypeScript partage une configuration stricte. L’API et les packages ciblent la résolution NodeNext, la web app utilise la résolution Bundler de Vite. Les packages exposent JavaScript et déclarations depuis `dist`.
- L’API utilise le mode watch de Node avec retrait des types en développement et compile en JavaScript pour l’exécution du build. Le web et l’API écoutent en local. Le proxy Vite donne au navigateur un accès de même origine à `/api` en développement.
