# Guide de rédaction et d’intégration

## Dossier à remettre au Product Owner et à l’assistant pédagogique

Transmettre [le contrat](CONTENT_CONTRACT.md), [les capacités](CONTENT_CAPABILITIES.md), [les gabarits](CONTENT_TEMPLATES.md) et le dossier [templates](templates/). Joindre le [PDD](../PDD.md), [la structure des projets](../experiences/PROJECT_STRUCTURE.md) et le [contrat de migration](CATALOG_MIGRATION.md).

1. Constituer un inventaire de 12 mondes, 69 expériences et 12 boss avec IDs officiels attribués une seule fois. Documenter les intitulés, les prérequis, les activités terminales de chaque monde et les éventuels IDs remplacés.
2. Préparer un catalogue JSON v1 distinct de la fixture. La structure de la carte peut être complète alors que des cours restent annoncés dans le fichier éditorial séparé.
3. Rédiger les cours progressivement à partir du gabarit Markdown. Organiser la théorie en titres hiérarchisés. Utiliser des blocs clôturés avec le langage `cpp`, des tableaux GFM et des formules LaTeX inline ou bloc. Ces conventions sont prises en charge par l’atelier éditorial.
4. Fournir un cahier des charges, les jalons, les défis facultatifs et les critères observables, sans solution d’exercice. Renseigner les indices non vides dans `hints` du fichier `experiences/<id>/metadata.json`, du plus léger au plus explicite. Pour chaque illustration, joindre la source, le droit d’usage et le texte alternatif.
5. Pour une démonstration, indiquer l’ID du projet et éventuellement le SHA, avec le résultat attendu si la démo est indisponible. Garder les sources personnelles hors remise sauf choix explicite de leur propriétaire.
6. Remettre le JSON structurel, les métadonnées d’édition, les fichiers de cours, les ressources et la table de correspondance des IDs. Signaler les références non résolues et les cours non publiés.

## Vérification d’une remise

Depuis la racine, avec la version de Node du dépôt et les dépendances installées :

```bash
pnpm test packages/content-schema/tests/catalog.test.ts
pnpm simulation:validate --catalog chemin/vers/catalogue-officiel.json
pnpm simulation:validate --demo
```

La commande avec `--catalog` vérifie le document en mode production et les correspondances des manifestes présents sous `experiences/`. Elle ne vérifie pas les fichiers Markdown, les images ni la disponibilité OCI. Pour une recette privée du catalogue intégré, configurer une instance isolée et pointer `CATALOG_PATH` côté API sur le document choisi, ou utiliser `CATALOG_FILE` monté en lecture seule par Compose de production.

Le [pipeline éditorial](../deployment/CI_CD.md#canal-éditorial-sa-020-a2) valide et empaquette indépendamment les contenus officiels compatibles. Pour valider directement le schéma runtime :

```bash
node --conditions=development --experimental-strip-types   apps/api/src/commands/check-editorial.ts content/editorial-fixture fixture
```

Remplacer le chemin et le mode par ceux du dossier officiel pour la recette SA-020-C. Les brouillons doivent rester dans un espace privé distinct, puisque le dépôt Git est public.
