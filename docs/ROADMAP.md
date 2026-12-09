# Roadmap

- A — SA-001 à SA-006 : fondations, installation et contrats. Accepté.
- B — SA-007 à SA-011 : campagne, atelier, simulation, Bronze. Accepté.
- C — SA-012 à SA-015 : carnet, musée, QG, recette E2E. Jalon MVP accepté.
- Production et simulations — DEP-006 → DEP-001 → DEP-007 → DEP-008 → DEP-003 → DEP-005 → DEP-002 → DEP-004. Cadrage validé le 1er décembre 2026. Implémenter et faire valider chaque ticket individuellement. DEP-001 et DEP-007 peuvent techniquement démarrer après DEP-006 ; l’ordre proposé privilégie d’abord la recette locale de la cible.
- D — SA-016 à SA-020 : campagne complète. SA-020 attend le contenu officiel ; le blocage éditorial ne bloque pas les tickets indépendants.
- E — SA-021 à SA-027 : preuves GitHub facultatives, export, versions du musée, lecture WASM et accessibilité.
- F — SA-028 à SA-032 : synchronisation et suivi des builds, contenu, comparaison et partage soumis à décision.

La première mise en ligne n’intervient qu’en DEP-002 après restauration réussie, audit et autorisation. La production technique peut être validée sur fixture en environnement isolé. Voir [critères](ACCEPTANCE.md), [graphe](DEPENDENCIES.md) et [backlog complet](BACKLOG.md).

## V1.1 — Beyond the Stars

La V1.0 (SA-001 à SA-032 et DEP-001 à DEP-008) est acceptée. V1.1 prolonge Singularity par une phase dédiée à l’exploration scientifique, à la mise en scène visuelle et à l’identité sonore.

1. [VIS-001](tickets/VIS-001.md) — Identité graphique des douze planètes.
2. [VIS-002](tickets/VIS-002.md) — Exploration et voyages interplanétaires.
3. [VIS-003](tickets/VIS-003.md) — Mise en scène des boss, récompenses et identité sonore.
4. [VIS-004](tickets/VIS-004.md) — Satellites, anomalies et exploration secondaire.

Chaque ticket démarre sur demande explicite et après vérification de ses dépendances. Le Product Owner valide chaque livraison et sa qualité artistique avant le ticket suivant. Les quatre tickets sont initialement `pending`. Voir le [guide de reprise](visual/CODEX_START_VIS.md).

## V1.2 — Showcase

Ordre recommandé après acceptation de VIS-001 à VIS-004

1. [SHOW-001](tickets/SHOW-001.md) — Landing et socle statique.
2. [SHOW-002](tickets/SHOW-002.md) — Démonstration publique sur données dédiées.
3. [SHOW-003](tickets/SHOW-003.md) — Étude de cas technique.
4. [SHOW-004](tickets/SHOW-004.md) — Recette isolée, frontière publique et canal dédié.
5. [SHOW-005](tickets/SHOW-005.md) — Langues, SEO et présentation professionnelle.

L’ouverture publique intervient après la recette des cinq tickets et sur autorisation explicite. Le [cadrage validé](showcase/SHOWCASE_VISION.md) fixe le nouveau domaine et la séparation avec l’Académie.

### Amélioration du portfolio après mise en ligne

1. [SHOW-006](tickets/SHOW-006.md) — Accès à la démo et présentation de l’auteur.
2. [SHOW-007](tickets/SHOW-007.md) — Réemploi des fonctionnalités de l’Académie dans une démo enrichie.
3. [SHOW-008](tickets/SHOW-008.md) — Étude de cas et diagrammes.

La première version est publique. Attendre la validation de SHOW-006 avant de lancer SHOW-007 et l’autorisation explicite avant tout push ou déploiement.
