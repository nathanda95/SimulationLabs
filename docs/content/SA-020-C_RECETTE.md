# Recette SA-020-C — 2 décembre 2026

Archive privée revue : `SimulationLabs-SA-020-B.zip`, SHA-256 `9c5b13a46fff2d673154e44ecde283f4a9ac328c8e8a510d6df04f50384315b5`. Les fichiers README et RAPPORT ont été lus avant la recette. L’archive a été extraite hors du dépôt. Le corpus original est resté intact.

## Résultats

| Contrôle | Résultat |
| --- | --- |
| Catalogue structurel Zod en mode production | Accepté. 12 mondes, 69 expériences, 12 boss, 17 quêtes, 16 succès, 13 compétences. Références, types d’événements et cycles contrôlés. |
| Validateur officiel de release | Refusé. Voir le diagnostic ci-dessous. |
| Publication | 69 métadonnées, dont exp-001 en `published` dans le candidat et 68 entrées `announced`. |
| Graphe obligatoire | Chaîne séquentielle. Chaque boss attend tous les Bronzes de son monde. Le monde suivant attend son boss. Simulation avec la fonction domaine réelle réussie avec les seuls 69 Bronzes et 12 validations de boss. |
| Récompenses | Aucun override dans le candidat. Bronze/Argent/Or à 100/50/30 XP, boss à 250 XP, quêtes à 40 XP sans plafond de catalogue. Les succès et compétences sont des projections de preuves, sans XP supplémentaires. |
| Intégration de projets | `pnpm simulation:validate --catalog` réussit avec zéro manifeste. L’absence de projet compilable et de bundle pour exp-001 concorde avec l’état `planned`. |
| Chromium avec API et PostgreSQL 16 isolés | Sommaire, 15 éléments KaTeX dont 12 blocs, 22 encadrés, 8 blocs C++ colorés et copie, 8 tableaux, 4 PNG effectivement décodés, cahier des charges, 7 étapes, 5 défis et 4 indices transmis par l’API. Premier indice révélé. Captures bureau et mobile à 390 px, sans défilement horizontal global. |
| API et progression | Argent avant Bronze refusé, Bronze à +100 puis +0 XP. Les cinq quêtes de la première expérience deviennent disponibles. Exp-002 devient éligible côté progression, mais l’état annoncé ferme son atelier et bloque démarrage et validation. Le premier boss et le deuxième monde restent verrouillés. |
| Contrôles du dépôt | Formatage, lint, typecheck, 64 tests Vitest, build et `git diff --check` réussis. |

Le parcours Chromium a chargé le corpus original via le chargeur utilisé au démarrage de l’API, dans un environnement local. Le test Zod en mode production est distinct du contrôle de release. Le rendu et les vérifications PostgreSQL ne qualifient donc pas l’archive pour publication.

## Incompatibilité de release

- Fichier `editorial/catalog.json`, champ `experiments[0].workshop` sur `exp-001`. Il contient `tabs: {}` et les quatre entrées de `hints`.
- Le schéma structurel accepte `workshop`, mais `loadEditorial(catalog, directory, true)` dans `apps/api/src/content/editorial.ts` interdit tout atelier v1 embarqué dans une release. La commande officielle retourne une erreur.
- Une copie jetable avec **uniquement ce champ retiré** a été acceptée par le validateur officiel pour les 69 expériences. La suppression seule ferait perdre les quatre indices dans l’atelier.
- Correction proposée à valider : déclarer `hints?: string[]` dans les métadonnées éditoriales et les transmettre à l’atelier. Après mise à niveau de la plateforme, déplacer les quatre valeurs à l’identique dans `editorial/experiences/exp-001/metadata.json` et retirer le bloc v1 devenu inutile. Aucun changement de texte, d’ordre ou d’ID requis.

## Migration et décisions

Aucun ID ne se recoupe entre le candidat et le catalogue fictif versionné `content/campaign.json`, dans les six collections. Ce constat porte sur le fichier du dépôt. Avant basculement, relever le catalogue réellement monté et faire l’inventaire en lecture seule de la base selon [le contrat de migration](CATALOG_MIGRATION.md). Garder les comptes et les données privées. Les IDs de recette ne reçoivent aucune équivalence officielle automatique. Un nettoyage ciblé nécessite un aperçu chiffré, une sauvegarde restaurée en recette et une autorisation distincte.

À valider par le Product Owner :

- Confirmer les douze projets terminaux dans les 69 expériences et les douze validations de synthèse séparées. La synthèse ajoute une preuve et 250 XP par monde, sans ajouter un projet.
- Confirmer les dix-sept quêtes et l’absence de plafond spécifique, dont la proposition « Expériences jumelles ». Les cinq défis de l’expérience 01 ont chacun une quête persistée distincte du texte pédagogique.
- Confirmer les IDs proposés comme stables après contrôle de la cible réelle. La première publication s’arrête après le cours 01 et ses quêtes tant que les expériences suivantes restent annoncées.

## Reproduire les validations

```bash
node --conditions=development --experimental-strip-types \
  apps/api/src/commands/check-editorial.ts "$racine/editorial" production
pnpm simulation:validate --catalog "$racine/editorial/catalog.json"
```

Pour la recette visuelle isolée, pointer `CATALOG_MODE=production`, `CATALOG_PATH` et `EDITORIAL_ROOT` vers la copie privée, utiliser une base dédiée avec compte de recette et ouvrir `/lab/exp-001?tab=cours`. Contrôler ensuite exp-002 et le premier boss. Captures privées locales dans `test-results/sa020c-cours01-bureau.png` et `test-results/sa020c-cours01-mobile.png`.

Statut : bloqué pour la release jusqu’à validation de la correction et nouvelle recette du validateur officiel. Aucun push, basculement ou migration de données.

## Nouvelle recette après correction

Le Product Owner a validé la structure, les décisions de gamification et le déplacement des indices. Le candidat privé `SimulationLabs-SA-020-C-candidat.zip` a pour SHA-256 `d08b393b218e69df96809b464c3dda997e4aba0c1a4f3e49d71ce44923af6818`. Son diff unifié reste privé. Seuls `editorial/catalog.json` et `editorial/experiences/exp-001/metadata.json` diffèrent. Les quatre chaînes sont conservées dans le même ordre. Les autres fichiers de la racine éditoriale sont inchangés octet pour octet.

- **Release** : validateur officiel en mode production réussi pour 69 expériences. Validation catalogue Zod et validation des manifestes réussies (zéro projet associé dans l’espace actuel). Le validateur continue de refuser les ateliers v1 embarqués et les indices privés dans les métadonnées non publiées d’une release.
- **Chromium, Fastify et PostgreSQL isolés** : comparaisons exactes avec les quatre chaînes de l’archive originale, dans la réponse API puis après chaque clic. 15 rendus KaTeX, 22 encadrés, 8 blocs C++, 4 PNG décodés et 8 tableaux. Pas de débordement à 390 px. Refus de la lecture, du démarrage et du claim pour exp-002. Bronze exp-001 à +100 puis +0 XP. Captures privées `test-results/sa020c-corrige-bureau.png` et `test-results/sa020c-corrige-mobile.png`.
- **Qualité** : formatage, lint, typecheck, 64 tests Vitest, 6 tests d’intégration PostgreSQL, build, validation du manifeste Raylib de démo et `git diff --check` réussis.
- **Migration** : sur sauvegarde synthétique restaurée localement, inventaire de cinq comptes et répétition de l’aperçu avec retour arrière. L’aperçu identique sur deux exécutions ciblait 3 événements pour 390 XP, 1 médaille et 3 lignes de progression. Une note, une pièce de musée et sa version, ainsi que l’autre compte de fixture, restent hors périmètre. Voir [procédure](CATALOG_MIGRATION.md). Les chiffres de production et le digest réellement installé restent à relever avant le basculement.
