# Instructions permanentes — Simulation Academy

## Mission et sources
Développer la plateforme, jamais les solutions des exercices pédagogiques sans demande explicite. Lire `docs/PDD.md`, `docs/DESIGN_SYSTEM.md`, `docs/ARCHITECTURE.md`, `docs/STATUS.md` `docs/DEPENDENCIES.md` et le ticket demandé avant toute modification. Le HTML de `docs/prototype/` est la référence graphique validée, à préserver intacte ; réimplémenter proprement en React, sans copier sa persistance de démonstration en production. En cas de conflit, respecter les décisions explicites récentes de l'utilisateur, puis les ADR, puis PDD et ticket ; signaler tout conflit.

## Workflow obligatoire
- Un seul ticket explicitement demandé à la fois. Vérifier les dépendances validées et l'état Git ; ne pas écraser le travail existant.
- Avant de coder : annoncer périmètre, approche, dépendances et tests. Ne pas faire de refonte hors ticket.
- Mettre le ticket `in_progress` dans `docs/STATUS.md` ; à la fin, `ready_for_review` si les critères sont satisfaits, sinon `blocked` avec motif. Seul l'utilisateur valide `accepted` (ou demande `changes_requested`). Ne pas passer automatiquement au suivant.
- Exécuter les vérifications disponibles : lint, typecheck, test, build et recette du ticket. Ne jamais prétendre qu'un test a réussi s'il n'a pas été exécuté. Documenter les commandes et résultats réels, fichiers, limites et procédure manuelle dans STATUS (journal).
- Ne pas push, déployer, créer de secrets ou modifier des services externes sans demande explicite. Ne pas désactiver les tests pour les faire passer.

## Exigences techniques
TypeScript strict, monorepo pnpm, React/Vite, Fastify, PostgreSQL/Drizzle, Zod, tests Vitest/Testing Library/Playwright selon pertinence. Contrats partagés sans dépendance serveur dans le navigateur. Migrations reproductibles. Sessions sécurisées, contrôle de propriété serveur, validation des entrées. XP transactionnel et idempotent, catalogue à IDs stables. GitHub facultatif, pas de notation automatique par commit. Données privées par défaut. Ne pas exécuter de code arbitraire côté serveur.

## Exigences UI
Singularity : laboratoire spatial sombre, carte planétaire centrale, cyan/violet et récompenses colorées. Ne pas remplacer par un dashboard générique. États vide/erreur/chargement, clavier, focus, reduced motion, responsive ; ne pas coder en dur les 69 nœuds. Comparer les écrans au prototype, joindre captures de recette lorsque possible.

## Frontière pédagogique
Fixtures clairement marquées fictives. Aucun cours réel, solution C++ ou catalogue canonique inventé. La démonstration technique JS/WASM de la plateforme n'est pas une solution d'exercice.

Les sources sous `experiences/` appartiennent au Product Owner. Codex développe la plateforme et les outils techniques. Toute modification d’une réalisation personnelle exige une autorisation explicite. Les cours, solutions pédagogiques et corrections automatiques d’algorithmes d’exercice sont hors mission. Les templates génériques et démonstrations techniques restent identifiables et séparés du cursus. Une compilation réussie ne valide aucun acquis et ne déclenche ni médaille ni XP.
