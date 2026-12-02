# Contrat du contenu pédagogique

## Catalogue accepté aujourd’hui

La source de vérité est [le schéma Zod](../../packages/content-schema/src/index.ts). Le lecteur API charge un document JSON unique en mémoire au démarrage. L’enveloppe stricte v1 contient `schemaVersion: 1`, `version` numérique majeure.mineure.correctif, `mode: "fixture" | "production"`, les tableaux `worlds`, `experiments`, `bosses`, `quests` et les options `achievements`, `skills`, `questXpCap`. En production, les trois premiers contiennent exactement 12, 69 et 12 entrées. Chaque monde a exactement un boss. Aucun champ arbitraire n’est accepté.

Les objets monde, expérience, boss et quête ont tous `id`, `title`, `summary`, `prerequisites: string[]`. Les identifiants sont des slugs ASCII minuscules séparés par des tirets, uniques entre ces quatre collections. Titres, résumés, critères et blocs textuels exigent du texte non vide. Les prérequis utilisent des IDs existants distincts et le graphe incluant l’appartenance au monde doit être acyclique. Une quête ne peut bloquer aucun autre type de nœud. Un monde ne dépend que de boss.

| Élément | Champs v1 | Interprétation et limites |
| --- | --- | --- |
| Monde | Champs communs | Ordre de tableau pour la numérotation. Position graphique calculée. Expériences et boss associés par leur `worldId`. Identité visuelle propre, coordonnées explicites et association directe de compétences à prévoir. |
| Expérience | Champs communs, `worldId`, `tiers` ; options `estimatedMinutes` entier positif, `medalXp`, `workshop` | `tiers.bronze` obligatoire, `silver` et `gold` facultatifs. Chaque palier fourni contient une liste non vide de critères. La durée est une donnée acceptée, pas une garantie d’affichage dans l’atelier. L’absence de `workshop` laisse un atelier minimal avec critères. |
| Boss | Champs communs, `worldId`, `objectives: string[]` non vide | `objectives` sert de checklist de synthèse. 250 XP fixes. Le monde suivant référence le boss dans ses prérequis. Cahier des charges et récompense personnalisée à prévoir. |
| Quête | Champs communs, `worldId`, `objectives: string[]` non vide, `xp?` | Branche facultative, checklist et état persistant. 40 XP par défaut, plafonnables par compte avec `questXpCap` facultatif. |
| Succès, compétence | `id`, `title`, `description`, `rule: { event, nodeId? }` | `event` vaut `bronze`, `silver`, `gold`, `boss` ou `quest`. `nodeId`, s’il est fourni, désigne une activité du type compatible. Identité unique dans chaque collection. Première preuve issue du registre. Compétences en liste, sans arbre ni règles composées. |
| Récompenses | `medalXp?: { bronze?, silver?, gold? }`, `quests[].xp?`, `questXpCap?` | Entiers de 0 à 100 000. Bronze/Argent/Or valent par défaut 100/50/30 XP. Les clés du registre sont stables et uniques par compte. Les succès et compétences n’ajoutent pas d’XP. |
| Ressources, projets, WASM | Aucun champ de lien dans le catalogue | Projet `simulation.json` et versions OCI dans des contrats distincts. Aucune intégration de ressources ou de version WASM au rendu du cours. |

### Atelier v1

`workshop` exige `tabs`, objet dont les seules clés facultatives sont `mission`, `cours`, `simulation`, `defis`, `carnet`, `code`. Une valeur est une liste de blocs stricts `{ kind: "text" | "question" | "observation", title: string, body: string }`. Options `hints: string[]` dans l’ordre de révélation et `demo: "orbit-preview"`. Pour une expérience, le carnet interactif remplace les blocs de l’onglet Carnet. La validation est déclarative, les critères sont confirmés manuellement. Bronze déverrouille le parcours, Argent est facultatif pour la campagne et Or marque la maîtrise.

## Contrat éditorial pour SA-020-B

Les fichiers suivants sont des **sources éditoriales** chargées depuis `EDITORIAL_ROOT`. Le schéma runtime est dans [editorial.ts](../../packages/content-schema/src/editorial.ts). Remettre un catalogue structurel et un dossier par ID d’expérience. Écrire les textes en Markdown UTF-8, sans MDX ni HTML exécutable. Les chemins sont relatifs au dossier du contenu et les illustrations sont des fichiers locaux. Les champs ci-dessous utilisent des objets stricts. Le fichier `catalog.json` reste distinct.

| Fichier ou objet | Champs |
| --- | --- |
| Métadonnées de monde | `worldId`, `visual` avec `asset` et `alt`, `position` avec `x` et `y`, `skillIds: string[]`. Garder les liens structurels et prérequis dans le catalogue. |
| Dossier d’expérience | `experienceId`, `difficulty: introductory | intermediate | advanced`, `learningObjectives: string[]`, `publication`, `coursePath?`, `briefPath?`, `steps`, `optionalChallenges`, `skillIds`, `resources`, `projectId?`, `simulations`. Garder durée, prérequis, critères et XP dans le catalogue v1. Placer les indices dans `hints?: string[]` des métadonnées éditoriales. |
| Étape ou défi facultatif | Objet `{ id, title, path }` dont `path` pointe sur une fiche Markdown. Les défis du cours ne sont pas automatiquement des quêtes persistées. |
| Boss éditorial (extension future) | `bossId`, `briefPath`, `learningObjectives: string[]`. La checklist v1 reste la source de validation. |
| Ressource | Objet `{ id, title, kind, path, alt? }` avec `kind: illustration | reference | attachment`. `alt` obligatoire pour une illustration. Une référence externe est citée dans le Markdown. |
| Simulation | Objet `{ projectId, commit? }`. Si fourni, `commit` est le SHA Git complet d’une version enregistrée. Le registre détermine disponibilité et lancement. Les URL de lancement éphémères ne sont jamais éditoriales. |

Le Markdown porte la théorie, les rappels C++, les mathématiques, les exemples et les sections d’exercices. Le cahier des charges peut être un fichier séparé. Pour une démonstration, déclarer sa référence dans les métadonnées et prévoir un lien ou emplacement éditorial. L’atelier consulte les métadonnées du registre pour déterminer la disponibilité. Le lancement intégré reste du ressort de SA-026.

## Publication progressive

| `publication.status` | Carte | Atelier |
| --- | --- | --- |
| `announced` | Visible, identifié comme à venir | Accès fermé |
| `draft` | Visible comme à venir, brouillon privé | Accès fermé hors prévisualisation autorisée future |
| `published` | Visible, avec état de progression | Accessible selon prérequis ; `coursePath` nécessaire |
| `archived` | Historique, avec remplacement éventuel | Atelier fermé ; QG, progression, médailles, XP et musée historique conservés |

`publication` contient `status`, éventuellement `publishedAt` en ISO 8601 et `replacedBy?` pour un ID distinct existant. La publication ne modifie aucun statut de progression, aucune médaille et aucun XP. Le plan de publication doit maintenir un parcours jouable et expliquer les routes arrêtées par du contenu futur. Les versions et les IDs restent indépendants de l’état de publication. Les contrôles s’appliquent à l’atelier, aux illustrations, au démarrage et aux validations. Le catalogue public expose seulement le statut, sans métadonnées privées du cours. Les documents v1 sans métadonnées conservent leur comportement historique.


### Chemins et conventions

- `worlds/<worldId>/metadata.json` et `experiences/<experienceId>/metadata.json` sous la racine éditoriale. Les fichiers d’une entrée sont résolus depuis son propre dossier. Les segments de dossier autorisent lettres ASCII, chiffres, tirets et soulignements ; le fichier a une extension simple. Les chemins absolus, traversées, URL et symlinks hors dossier sont refusés. Une release refuse aussi les symlinks et fichiers non déclarés.
- Markdown CommonMark et GFM, math inline `$…$` et bloc `$$…$$`, code clôturé `cpp`. Les illustrations utilisent `![Texte](figure.png)` et une ressource déclarée. Les types acceptés sont PNG, JPEG, GIF et WebP. La légende et le texte alternatif proviennent de la ressource déclarée.
- Un encadré commence par un paragraphe de citation portant seul `[!CONCEPT]`, `[!INFO]`, `[!ATTENTION]`, `[!ERREUR]`, `[!CPP]`, `[!ASTUCE]`, `[!EXEMPLE]`, `[!EXERCICE]` ou `[!DEFI]`, suivi d’une ligne de citation vide et du corps. Les titres du cours génèrent le sommaire.
- Les démonstrations peuvent déclarer `preparation: "planned" | "uncompiled"`. Sans cet attribut, leur disponibilité est déduite du registre pour la version demandée ou sa version active. Les références de projet doivent désigner une expérience ou un boss du catalogue.
- Une release officielle exige une métadonnée par expérience. Pour les états autres que `published`, livrer uniquement la métadonnée publique minimale. Les brouillons et ressources privées restent hors du dépôt public et de l’artefact.

### Indices du cours

Dans `experiences/<id>/metadata.json`, `hints` est une liste facultative de chaînes non vides, révélées dans l’ordre du tableau. Pour un atelier éditorial, seule la métadonnée fait foi. Dans une release, les entrées non publiées ne peuvent pas embarquer d’indices. Les ateliers historiques continuent de lire `workshop.hints`.
