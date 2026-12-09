# SHOW-004 — Exposition publique et sécurité

Priorité P1 · taille L · statut initial `pending`.

## Objectif et dépendances

Préparer l’exploitation indépendante de Showcase et démontrer la séparation avec l’Académie, l’administration et les simulations privées. Dépend des quatre VIS, de SHOW-001 à SHOW-003 et des capacités d’exploitation DEP-001, DEP-002, DEP-004 et DEP-005. La mise en ligne publique requiert aussi la recette SHOW-005 et une autorisation explicite. Voir la [décision d’architecture](../showcase/SHOWCASE_VISION.md).

## Spécifications et contraintes

- Réserver `showcase.nathanda95.fr` à la vitrine et à la démo publiques. Préserver strictement le DNS, le routage, Cloudflare Access et l’authentification de `simulation-lab.nathanda95.fr`. Préserver l’origine privée des simulations. Toute configuration réelle de Cloudflare fera l’objet d’une autorisation ultérieure.
- Préparer un service Docker dédié au contenu statique sur l’Ubuntu actuel, lié à la boucle locale. Le port `18081` est déjà affecté aux simulations privées. Utiliser `127.0.0.1:18082`, port confirmé libre sur Ubuntu et validé par le Product Owner. Réutiliser le tunnel existant via une route limitée au nouveau nom d’hôte, sans nouveau port entrant ni dépôt. Aucun besoin de base identifié.
- Limiter l’image aux artefacts publics et le runtime à ses ressources. Aucun secret privé, accès à PostgreSQL, volume privé, donnée personnelle, brouillon ou routage vers l’API privée. Refuser les routes API et d’administration non définies. Prévoir CSP et en-têtes adaptés, isolation du lecteur WASM si nécessaire et protections proportionnées contre les abus.
- Construire depuis des entrées explicitement approuvées. Consigner identité, version et digest des simulations autorisées, et vérifier les fichiers finaux servis, dont JS, WASM, archives, métadonnées et sourcemaps éventuelles. Écarter les bundles inconnus et vérifier que le runtime n’accède à aucune origine privée.
- Créer un canal CI/CD indépendant avec déclenchements par chemins et dépendances. Les changements exclusifs Showcase reconstruisent Showcase seul. Une modification partagée reconstruit uniquement les consommateurs concernés. Préserver les pipelines existants. Publier des images versionnées, promouvoir par digest après healthcheck et documenter la restauration de la dernière image saine, indépendamment de l’Académie.

## Acceptation, tests et recette

Sur environnement isolé, vérifier le refus des routes privées, les montages et réseaux minimaux, le manifeste des ressources publiques, les réponses aux chemins non prévus et l’absence de requête navigateur vers l’Académie. Couvrir les changements Showcase seuls, Académie seuls et partagés dans les filtres CI. Démontrer le rollback Showcase après une image non saine. Documenter le test ultérieur depuis une session non authentifiée, avec contrôle du refus d’accès à l’Académie, à l’administration et aux simulations privées. Livrer les preuves CI et une capture de Showcase et de son état d’erreur sur l’instance de recette. Une mise en ligne ultérieure exige SHOW-005 accepté et un accord explicite.
