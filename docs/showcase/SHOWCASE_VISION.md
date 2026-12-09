# SimulationLabs V1.2 — Showcase

Showcase permet à un recruteur de comprendre le produit, de parcourir une démonstration interactive et d’examiner l’architecture de SimulationLabs sans compte. Singularity et Beyond the Stars guident le rendu. Le cursus cible compte 69 expériences. La vitrine distingue ce périmètre du nombre de cours effectivement publiés, avec une source et une date pour tout chiffre présenté.

## Domaines validés

| Origine | Usage |
| --- | --- |
| `https://simulation-lab.nathanda95.fr` | Académie privée. DNS, routage, Cloudflare Access et authentification à préserver intégralement. |
| `https://showcase.nathanda95.fr` | Vitrine et démonstration publiques, servies sans compte après autorisation de mise en ligne. |
| `https://simulations.nathanda95.fr` | Origine privée existante des simulations, hors du périmètre Showcase. |

Cette décision remplace le cadrage initial qui laissait les domaines ouverts.

## Application et données

Application dédiée `apps/showcase` dans le monorepo. Privilégier React/Vite et une sortie statique autonome. Réutiliser les composants de `packages/ui`, les portraits, les cartes, le lecteur et les moteurs VIS lorsque leurs dépendances le permettent. Les éléments encore couplés aux requêtes de `apps/web` peuvent être extraits avec des entrées explicites pour données, navigation et actions. Vérifier la régression côté Académie après toute extraction.

Showcase consomme des ressources fictives ou explicitement approuvées, répertoriées avec provenance et version. La démo conserve son état dans le navigateur, sur son origine, avec une commande de réinitialisation. Seuls les bundles WASM sélectionnés explicitement sont publiables. Restent exclus les comptes, le carnet, la progression personnelle, les réalisations privées, les brouillons, les solutions du cursus et les volumes des simulations privées. Aucun accès à l’API privée, à PostgreSQL ou aux secrets de l’Académie.

## Hébergement et livraison

Service Docker statique dédié sur Ubuntu, lié à `127.0.0.1`, avec réseau et contexte de build restreints. Le port `18081` est déjà affecté à l’origine privée des simulations selon la documentation d’exploitation. Le Product Owner confirme que le port `18082` est libre sur Ubuntu et valide `127.0.0.1:18082` pour Showcase. Une future route sur le tunnel Cloudflare existant desservira uniquement le nouvel hôte. Aucun port entrant sur la box, nouveau dépôt ou besoin de base identifié.

Canal CI/CD indépendant, filtré selon les dépendances consommées. Une modification exclusivement Showcase déclenche sa chaîne seule. Un changement partagé déclenche les consommateurs concernés. Promotion sur image versionnée et identifiée par digest, vérification de santé et retour à l’image saine précédente. L’inspection porte sur l’image finale et les ressources servies, y compris les JS et WASM. Voir [SHOW-004](../tickets/SHOW-004.md) pour les preuves et les conditions de mise en ligne.

## Parcours et jalons

Landing cinématographique, exploration galactique guidée, activité et médaille fictives, simulation autorisée, musée de démonstration, étude de cas technique et version française et anglaise. Les tickets définissent le détail de chaque livraison. [Ordre recommandé](../ROADMAP.md#v12--showcase) · [Guide de reprise](CODEX_START_SHOW.md).
