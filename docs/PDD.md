# Simulation Academy — Product Design Document (PDD)

> **Phase post-MVP.** Les sections historiques sur les dépôts de simulations indépendants, la publication WASM, le déploiement et les dépendances des tickets concernés sont actualisées par [l’architecture](ARCHITECTURE.md), le [backlog canonique](BACKLOG.md) et la [roadmap](ROADMAP.md). Les projets personnels résident dans le monorepo officiel ; les tickets DEP livrent l’infrastructure et les tickets SA ses usages. L’accès de production reste réservé au propriétaire.


**Version :** 0.1 — 30 novembre 2026  
**Statut :** première spécification de référence, prête à être découpée en tickets  
**Projet parent :** SimulationLabs  
**Nature du document :** conception du produit et de la plateforme uniquement ; le contenu des cours est volontairement hors périmètre.

> **Légende des décisions** : **[VALIDÉ]** = acquis de la conversation initiale ; **[PROPOSÉ]** = choix recommandé dans ce PDD, à ajuster pendant la conception ; **[DIFFÉRÉ]** = hors MVP ; **[À CADRER]** = paramètre qui dépendra des contenus pédagogiques détaillés. Le fait qu'un point figure dans ce document ne signifie pas qu'il était déjà validé.

---

## 1. Résumé exécutif

**Simulation Academy** est une plateforme web personnelle et gamifiée pour apprendre à concevoir des simulations en construisant, observant, expérimentant et documentant de vrais petits projets. Elle constitue la partie « produit » de SimulationLabs : la formation est une **campagne jouable**, pas une collection de pages de cours.

Le cursus cible **12 mondes, 69 expériences et 12 boss** **[VALIDÉ]**, répartis sur un horizon indicatif de **6 à 9 mois**, sans durée imposée. L'utilisateur doit obtenir un résultat concret et visuel très régulièrement, idéalement à presque chaque session et au minimum dans des cycles de **1 à 3 jours**. L'Academy propose des niveaux Bronze, Argent et Or, des XP, des succès, un arbre de compétences, des quêtes secondaires, un musée des simulations et un carnet de recherche. Le site centralise l'expérience et peut s'appuyer sur GitHub comme trace du travail ; **il ne devient pas une moulinette qui note chaque push**.

**Promesse :** « Chaque session me rapproche de la maîtrise des simulations et laisse quelque chose de tangible à montrer, modifier ou réutiliser. »

## 2. Vision, principes et limites

### 2.1 Objectifs produit

1. Donner envie de revenir **par curiosité et plaisir**, pas par culpabilisation.
2. Transformer une progression théorique longue en **courtes boucles d'accomplissement**.
3. Montrer la maîtrise par des créations observables plutôt que par une simple jauge de lecture.
4. Permettre l'accès aux progrès, cours, projets et démonstrations **depuis un navigateur, sur plusieurs appareils**.
5. Produire un portfolio vivant : les expériences terminées enrichissent le **Musée des simulations**.
6. Préserver la liberté de changer de monde, de ralentir ou d'explorer une quête annexe.
7. Concevoir une architecture que Codex peut implémenter par tickets indépendants, testables et livrables.

### 2.2 Principes d'expérience **[VALIDÉ]**

- **Apprendre → construire → expérimenter** : une boucle de référence d'environ 15–30 min, 30–90 min, puis 15–30 min, modulable selon les disponibilités.
- **Théorie courte** : jamais de longues séances purement passives ; passage à la pratique idéalement avant 30–45 min.
- **Récompense visible** : dès que possible, un élément se déplace, réagit, change de forme ou produit une observation.
- **Petites victoires** : mini-projets autonomes, screenshots, variantes amusantes, défis créatifs et découvertes.
- **Aucun rythme punitif** : pas de série quotidienne obligatoire, pas de remise à zéro après absence, pas d'échéance bloquante.
- **Droit à la curiosité** : changer temporairement de module sans perdre la progression.
- **Pas de refactorisation prématurée** : l'architecture du projet pédagogique doit évoluer quand le besoin se manifeste.
- **Code écrit par l'apprenant** : l'IA ne livre pas le code des exercices par défaut ; elle peut être sollicitée explicitement en aide, sans court-circuiter l'apprentissage.

### 2.3 Public et mode d'exploitation

**MVP [PROPOSÉ] :** un utilisateur principal, avec structure multiutilisateur possible, interface en français, ordinateur prioritaire pour créer et mobile adapté pour lire, consulter la campagne, les résultats et le carnet. Pas de fonctionnalité sociale obligatoire.

### 2.4 Hors périmètre de ce PDD

- Rédaction des leçons, explications scientifiques, démonstrations mathématiques et corrigés.
- Liste détaillée et séquençage définitif des 69 expériences : à importer depuis la conversation « cours » via un catalogue versionné.
- IDE cloud universel exécutant arbitrairement n'importe quel langage.
- Évaluation algorithmique punitive ou en continu de tous les commits.
- Réseau social, leaderboard public, boutique, monétisation, application native.

## 3. Périmètre et structure de la campagne

### 3.1 Hiérarchie canonique

```text
Simulation Academy
└── Campagne (12 mondes)
    └── Monde (thématique scientifique/technique)
        ├── Expériences (69 au total)
        │   ├── Introduction / mission
        │   ├── Atelier interactif
        │   ├── Défi Bronze (socle)
        │   ├── Défi Argent (approfondissement facultatif)
        │   ├── Défi Or (créativité/maîtrise facultative)
        │   ├── Preuves et artefacts
        │   └── Entrée de carnet
        ├── Quêtes secondaires (facultatives)
        └── Boss du monde (12 au total)
```

Les **titres, descriptions, prérequis et nombres d'expériences par monde** seront fournis par un manifeste de contenu. Aucun nom de monde ou d'expérience n'est inventé dans ce PDD : la structure 12/69/12 est figée, le détail relève du chantier pédagogique séparé. **[À CADRER]**

### 3.2 Parcours et déblocages **[PROPOSÉ]**

- Un nœud peut être `locked`, `available`, `in_progress`, `completed` ou `mastered`.
- `completed` signifie que le **Bronze** est validé. `mastered` signifie que l'**Or** est validé ; l'Argent ne verrouille rien.
- Les prérequis sont déclarés dans le catalogue comme un **graphe orienté acyclique** ; ils ne sont pas codés à la main dans l'interface.
- Le boss devient disponible une fois les expériences Bronze **requises** du monde terminées, selon le manifeste.
- Battre le boss débloque la transition principale vers le monde suivant ; les quêtes secondaires et les médailles supérieures ne doivent jamais bloquer la campagne.
- Il est possible de rejouer, améliorer, comparer plusieurs versions ou revenir sur un ancien monde.
- Une quête secondaire peut renvoyer vers un ancien concept et rester accessible après avoir quitté son monde.
- La campagne indique toujours **la prochaine action utile**, ainsi qu'une alternative courte si l'apprenant manque de temps.

### 3.3 Boss de monde

Un boss est un **projet de synthèse**, non un QCM final : il combine les acquis du monde dans une simulation présentable. Son critère d'achèvement est décrit par le manifeste pédagogique. Le boss produit au minimum un statut, une preuve facultative ou attachée, et une vignette potentielle dans le musée. Il ne faut pas présumer qu'un résultat scientifique s'évalue avec un simple booléen automatique.

## 4. Progression, récompenses et motivation

### 4.1 Boucle de jeu principale

**Choisir une mission → découvrir l'objectif → modifier/faire tourner une expérience → obtenir un résultat → noter ce qu'on a compris → valider l'étape → recevoir une récompense → débloquer une possibilité.**

Cette boucle doit pouvoir se conclure même pendant une courte session. Le retour visuel, la validation Bronze et la publication au musée sont des récompenses **différentes** : elles ne doivent pas être confondues en un seul bouton.

### 4.2 XP et niveaux — barème initial **[PROPOSÉ]**

| Événement | XP | Attribution |
|---|---:|---|
| Première validation Bronze d'une expérience | +100 | Unique par expérience |
| Première validation Argent | +50 | Unique par expérience |
| Première validation Or | +30 | Unique par expérience |
| Premier résultat/artefact visualisable lié à l'expérience | +20 | Unique par expérience |
| Boss de monde terminé | +250 | Unique par boss |
| Quête secondaire terminée | +40 | Unique par quête |
| Première note de recherche pertinente liée à une expérience | +10 | Maximum une par expérience |

Le barème est **indicatif** et configurable. Un push GitHub, une connexion, un rafraîchissement de page, une nouvelle exécution ou une note répétée **ne créent pas d'XP en boucle**. Les niveaux sont des indicateurs de parcours ; ils **n'ouvrent pas des compétences indispensables**. Les récompenses s'appliquent via un registre d'événements idempotent : `(user_id, reward_key)` unique. Une correction de validation est auditée et peut recalculer le total depuis ce registre.

### 4.3 Médailles et succès

- **Bronze** : j'ai réalisé l'expérience fonctionnelle minimale.
- **Argent** : j'ai expliqué, mesuré ou étendu le résultat.
- **Or** : j'ai exploré une variante avancée ou créative.
- **Succès** : événements marquants (premier résultat animé, premier boss, première publication au musée, première hypothèse vérifiée, exploration de plusieurs mondes). Les intitulés définitifs relèvent du design éditorial.
- **Compétences** : carte visuelle de domaines maîtrisés ; les progrès sont calculés depuis les activités effectivement validées, pas depuis des clics de lecture.

Les succès secrets sont possibles plus tard, sans mécanisme d'addiction artificiel. Aucun « daily reward », compteur de jours consécutifs, sanction d'absence ou déblocage payant.

### 4.4 Quêtes secondaires

Trois familles **[PROPOSÉ]** : *créatives* (rendre une simulation surprenante), *scientifiques* (formuler puis tester une hypothèse), *techniques* (optimiser, instrumenter ou comparer). Elles attribuent un peu d'XP et des souvenirs dans le musée, mais ne sont jamais nécessaires au déblocage du prochain monde. Elles proposent, quand c'est possible, une récompense visible en moins de 90 minutes.

## 5. Parcours utilisateur et écrans

### 5.1 Navigation principale **[PROPOSÉ]**

1. **Accueil / QG** : mission à reprendre, prochaine petite victoire, niveau/XP, derniers résultats, progression globale.
2. **Campagne** : carte des 12 mondes, connexions, boss, nœuds disponibles, médailles, progression.
3. **Atelier** : leçon interactive, consignes, manipulation/visualisation, notes, validations, indices.
4. **Musée** : collection des projets et versions, galerie filtrable, démonstration jouable lorsque disponible.
5. **Carnet de recherche** : hypothèses, paramètres, observations, captures, liens GitHub, comparaisons.
6. **Quêtes et succès** : défis secondaires disponibles et collection de récompenses.
7. **Profil / Paramètres** : préférences, connexions GitHub, export des données, accessibilité.
8. **Administration de contenu** **[DIFFÉRÉ]** : import et prévisualisation des manifestes sans toucher au code.

### 5.2 Écran Accueil / QG

Objectif : répondre en quelques secondes à « Qu'est-ce que je peux construire maintenant ? ». Contenu : carte « Reprendre mon expérience », proposition « Petite mission de 20 min » (si présente dans les métadonnées), XP/niveau non dominant, dernière réussite visuelle, aperçu des mondes, raccourcis musée/carnet. Un retour après une longue pause n'affiche jamais une remarque culpabilisante.

### 5.3 Écran Campagne

Carte navigable en 2D : 12 territoires distincts, chemins, nœuds, boss et état d'avancement. Un clic sur un monde ouvre un détail : description courte, expériences, boss, compétences concernées, médailles, prochaines actions. Sur mobile, une **liste arborescente** accessible remplace la carte si nécessaire. Une vue « liste » accessible reste toujours possible sur ordinateur.

### 5.4 Écran Atelier (cœur du produit)

**Disposition desktop recommandée :** panneau mission/cours à gauche ; aire centrale de simulation/éditeur/visualisation ; panneau droit d'observations et objectifs ; barre de progression discrète. Sections repliables : *mission*, *expérimenter*, *indices progressifs*, *mes notes*, *preuves*, *valider*. Une simulation peut être exécutée/pausée/réinitialisée, disposer de paramètres manipulables et fournir des captures/exports lorsque son moteur le prend en charge. **Il ne s'agit pas de faire un IDE complet dès le MVP**.

Les cours sont représentés par des unités de contenu structurées : texte, formule, question, manipulation, espace de code facultatif, sortie/observation, contrôle de compréhension, challenge et aide. **Leur rédaction se fera dans l'autre conversation.** L'Academy rend ces blocs mais n'impose pas qu'ils soient tous présents dans chaque expérience.

### 5.5 Musée des simulations

Chaque entrée est une **pièce de collection** comportant : titre, monde/expérience, date, miniature, état Bronze/Argent/Or, description personnelle, tags, paramètres notables, lien GitHub éventuel, ressources de démonstration. Les pièces peuvent être `draft`, `published` ou `archived`. Le musée peut afficher une version publiée qui reste stable même si le projet GitHub évolue. L'absence de WASM n'empêche pas de publier une image, une vidéo courte ou un lien de démonstration.

### 5.6 Carnet de recherche

Chaque note possède un titre, une date, un lien optionnel à une expérience et des rubriques simples : **hypothèse**, **protocole/paramètres**, **résultat**, **interprétation**, **prochaine idée**. La saisie rapide doit être possible sans remplir toutes les rubriques. Support du Markdown, de captures et de liens ; historisation minimale et export Markdown/JSON. Le carnet constitue une mémoire scientifique, **pas** un formulaire administratif obligatoire à chaque étape.

### 5.7 Premier lancement et retours

- **Onboarding** : expliquer l'objectif, la campagne et ce qu'est une petite victoire ; permettre une première démonstration exploratoire sans compte GitHub.
- **Compte local** : création/connexion sécurisée ; compte GitHub optionnel, dissocié de l'obligation de progresser.
- **Premier succès** : visualiser un résultat, enregistrer une note ou terminer une première activité guidée ; l'objectif est de tester la boucle produit, pas d'enseigner ici son contenu.
- **Retour après absence** : bouton « Reprendre » + récapitulatif du dernier état, sans deadline manquée.

## 6. Intégration GitHub — coopération, pas moulinette

### 6.1 Rôle **[VALIDÉ pour l'intention, PROPOSÉ pour les détails]**

GitHub est le **journal technique et le stockage de code**, tandis que Simulation Academy est le **journal pédagogique et l'expérience de jeu**. La plateforme ne doit pas assimiler « plusieurs commits » à « meilleure compréhension ». La connexion est **optionnelle** au départ.

### 6.2 V1 : liaison légère et explicite

1. L'utilisateur lie son compte GitHub.
2. Il choisit un dépôt existant et, si nécessaire, un répertoire pour son expérience.
3. L'Academy affiche le dépôt, la branche, le dernier commit connu et les liens utiles.
4. Il rattache manuellement un commit, une release ou une URL de démonstration comme **preuve de réalisation**.
5. Il valide explicitement le palier Bronze/Argent/Or dans l'Academy selon les règles de l'expérience.
6. Une synchronisation ponctuelle peut actualiser le dernier commit. Elle n'attribue ni médaille ni XP à elle seule.

### 6.3 V2 : enrichissement

- GitHub App à permissions minimales et **sélection des dépôts autorisés** ; lecture de métadonnées et éventuellement du contenu seulement si la fonctionnalité le nécessite.
- Webhooks avec signature vérifiée, idempotence et remise en file ; rafraîchissement de l'état des artefacts après `push`/`release`.
- Suggestions de preuves et connexion entre versions publiées au musée et tags/releases.
- Templates d'expériences et création de dépôts uniquement sur action explicite, avec consentement à l'écriture.
- Contrôles de build/tests CI **informatifs**, activables par expérience ; ils ne deviennent pas un système de notation systématique à chaque push.

### 6.4 États et erreurs

`disconnected`, `connected`, `syncing`, `degraded`, `revoked`. En cas de panne GitHub, de limite d'API ou de révocation : l'Academy reste utilisable, n'efface aucun progrès local et présente un bouton de resynchronisation. Les données privées de dépôt ne deviennent jamais publiques dans le musée sans action volontaire.

## 7. Simulations interactives et WebAssembly

### 7.1 Deux couches indépendantes

- **Couche pédagogique/produit** : consignes, progression, carnet, récompenses, objets de musée.
- **Couche moteur** : composants capables de produire un état de simulation et une visualisation ; les sources des simulations peuvent vivre dans des dépôts GitHub indépendants.

WebAssembly est un **moyen d'exécuter dans le navigateur des moteurs compilés**, pas une obligation pour tous les exercices. Une simulation JavaScript/TypeScript ou une visualisation statique est acceptable pour les premières expériences.

### 7.2 Contrat d'une démonstration intégrée **[PROPOSÉ]**

Le front consomme une interface `SimulationAdapter` versionnée : `init(config)`, `start()`, `pause()`, `step(dt)`, `reset()`, `setParameter(key,value)`, `getSnapshot()`, `dispose()`. Des capacités optionnelles indiquent `canStep`, `canCapture`, `canExport`, `canEditParameters`. Un module ne promet que les capacités qu'il implémente. Le runtime peut être `js`, `wasm` ou `external`.

### 7.3 Chaîne de publication WASM **[PROPOSÉ]**

```text
Code source de la simulation (dépôt GitHub)
    → compilation en CI (chaîne à définir selon le langage)
    → artefacts versionnés (.wasm + JS de chargement + manifest)
    → validation des métadonnées / intégrité
    → publication contrôlée dans le musée
    → chargement à la demande dans le navigateur
```

**Aucune compilation de code arbitraire côté serveur** n'est nécessaire pour le MVP. Un worker navigateur et des limites de taille, de temps et de mémoire protègent l'interface des moteurs trop gourmands. Une expérience qui ne compile pas garde son statut pédagogique et peut conserver une preuve statique. Le langage source précis de la simulation sera déterminé par le parcours pédagogique, pas par ce PDD.

### 7.4 Rendu

Par défaut, rendu **Canvas 2D** pour les projets simples ; WebGL/Three.js seulement lorsqu'un monde le justifie. API de capture normalisée ; animation stoppée en arrière-plan ; chargement différé et nettoyage des moteurs au changement de page. Respect de `prefers-reduced-motion` pour les animations décoratives.

## 8. Architecture technique recommandée **[PROPOSÉ]**

### 8.1 Choix pragmatiques

| Couche | Proposition | Motif |
|---|---|---|
| Frontend | React + TypeScript + Vite | Familiarité, rapidité de développement, excellent outillage |
| UI | Tailwind CSS + composants accessibles, design tokens | Cohérence et vitesse |
| État distant | TanStack Query ; état local limité | Cache, erreurs et synchronisation explicites |
| Backend | Node.js + TypeScript + Fastify | API typée, légère et extensible |
| Validation/contrats | Zod + schémas OpenAPI | Même structure entre API, front et contenu |
| Base | PostgreSQL + Drizzle ORM | Persistance, migrations et contraintes solides |
| Authentification | Sessions sécurisées par cookies HttpOnly | Web app classique ; GitHub dissocié de l'auth utilisateur |
| Contenus | MDX/Markdown + manifestes JSON/YAML validés | Versionnables dans Git, sans CMS prématuré |
| Visuels | Canvas 2D ; moteur WASM via Worker si pertinent | Résultats interactifs sans infrastructure lourde |
| Test | Vitest + Testing Library + Playwright | Unitaires, composants, E2E |
| Déploiement | Docker Compose, reverse proxy HTTPS, PostgreSQL sauvegardé | Simple sur VPS ou serveur personnel |
| CI | GitHub Actions lint/typecheck/test/build | Qualité avant déploiement |

**Non retenu pour le MVP :** microservices, Kubernetes, Redis par défaut, éditeur multi-langage à compilation distante, système de jobs complexe, reconnaissance automatique de la qualité scientifique du code.

### 8.2 Diagramme logique

```text
Navigateur
 ├─ React : QG, Campagne, Atelier, Musée, Carnet
 ├─ SimulationAdapter JS/WASM (Web Worker, Canvas)
 └─ Session / requêtes API
       │ HTTPS
       ▼
API Fastify
 ├─ Authentification / Profil
 ├─ Catalogue / Prérequis
 ├─ Progression / XP / Succès
 ├─ Carnet / Musée / Fichiers
 └─ Intégration GitHub (optionnelle)
       │
       ├── PostgreSQL (données et registres de récompenses)
       ├── Stockage d'objets (captures, bundles publiés) [ultérieur]
       └── GitHub API / Webhooks

Référentiel de contenu versionné ──(validation au build)──> Catalogue API
```

### 8.3 Monorepo proposé

```text
simulation-academy/
  apps/
    web/                  # React/Vite
    api/                  # Fastify
  packages/
    domain/               # Types, règles de progression, XP
    ui/                   # Composants et tokens de design
    content-schema/       # Manifestes et validation
    simulation-sdk/       # SimulationAdapter et chargement JS/WASM
  content/
    campaign.json         # 12 mondes / 69 expériences / 12 boss, fourni séparément
    worlds/               # Métadonnées de monde
    experiments/          # Descripteurs, cours plus tard
    quests/               # Quêtes annexes
  infra/
    docker/
  docs/
    PDD.md
    adr/
  .github/workflows/
  docker-compose.yml
```

Si le contenu n'est pas encore prêt, `content/campaign.json` contient **une structure de test explicitement fictive**, non présentée comme le vrai programme. La validation métier refuse un catalogue de production contredisant les totaux attendus 12/69/12 une fois activé.

## 9. Modèle de données initial

| Entité | Champs structurants | Remarques |
|---|---|---|
| `users` | `id`, `email`, `display_name`, `created_at` | Un compte ne dépend pas de GitHub |
| `profiles` | `user_id`, `preferences_json`, `last_seen_at` | Pas de streak punitive |
| `worlds` / `experiments` / `bosses` | `slug`, `title`, `content_version`, `prerequisites` | Catalogue issu du dépôt de contenu ; peut être projeté en DB ou lu côté serveur |
| `progress` | `user_id`, `node_id`, `status`, `started_at`, `completed_at` | Unique `(user_id,node_id)` |
| `medals` | `user_id`, `experiment_id`, `tier`, `awarded_at` | Un enregistrement unique par palier |
| `reward_events` | `id`, `user_id`, `reward_key`, `xp_delta`, `source_id`, `created_at` | `UNIQUE(user_id,reward_key)` ; source de vérité XP |
| `achievements` / `user_achievements` | `slug`, `criteria`, `user_id`, `awarded_at` | Récompenses une fois |
| `quests` / `quest_progress` | `slug`, `world_id`, `status`, `completed_at` | Non bloquantes |
| `research_notes` | `id`, `user_id`, `experiment_id?`, `body_md`, `updated_at` | Markdown et export |
| `museum_items` | `id`, `user_id`, `experiment_id?`, `title`, `visibility`, `published_version_id?` | Publication explicite |
| `museum_versions` | `id`, `item_id`, `preview_asset`, `artifact_ref`, `metadata_json` | Versions immuables |
| `github_connections` | `user_id`, `github_user_id`, `installation_id?`, `state` | Jetons secrets chiffrés hors de cette table ou en stockage protégé |
| `repository_links` | `id`, `user_id`, `node_id`, `repo_full_name`, `branch`, `path?` | Périmètre autorisé |
| `evidence` | `id`, `user_id`, `node_id`, `kind`, `uri`, `commit_sha?`, `created_at` | Preuves explicites, sans auto-notation |
| `activity_events` | `id`, `user_id`, `type`, `metadata_json`, `created_at` | Timeline, audit, télémétrie minimale |

**Règle d'intégrité :** le catalogue versionné fournit l'identité stable de chaque nœud (`slug`/`id`) ; les changements de contenu n'écrasent jamais silencieusement le progrès. Une migration du catalogue définit une table de correspondance lorsque l'identifiant change.

## 10. Contrats et règles métier critiques

### 10.1 API HTTP indicative **[PROPOSÉ]**

```text
GET    /api/me
GET    /api/campaign
GET    /api/worlds/:slug
GET    /api/experiments/:slug
GET    /api/progress
POST   /api/progress/:nodeId/start
POST   /api/experiments/:id/medals/:tier/claim
POST   /api/bosses/:id/complete
GET    /api/rewards
GET    /api/quests
POST   /api/quests/:id/complete
GET    /api/notes
POST   /api/notes
PATCH  /api/notes/:id
GET    /api/museum
POST   /api/museum/items
POST   /api/museum/items/:id/publish
GET    /api/github/connection
POST   /api/github/repositories/link
POST   /api/github/sync
POST   /api/github/webhooks
GET    /api/me/export
```

Les actions sensibles ont des contrôles d'appartenance (`user_id`) et des schémas d'entrée. Les endpoints `claim` représentent une **déclaration d'accomplissement appuyée par les règles du contenu**, pas une certification scientifique automatique.

### 10.2 Machine de progression

- `locked → available` : prérequis satisfaits.
- `available → in_progress` : l'utilisateur démarre.
- `available/in_progress → completed` : Bronze acquis.
- `completed → mastered` : Or acquis.
- Argent et Or n'effacent pas Bronze ; répéter un événement ne crédite pas de nouveau les XP.
- Le recalcul des prérequis est **transactionnel** avec la validation d'un boss ou d'une expérience.
- Un changement de version de contenu conserve les récompenses déjà obtenues, à moins d'une migration explicitement définie.

### 10.3 Autonomie et absence de GitHub

- Un utilisateur non connecté à GitHub peut consulter, apprendre, noter, enregistrer des médailles, participer aux quêtes et publier une image dans son musée.
- Un webhook non livré ou dupliqué ne change pas les XP.
- Une erreur WASM n'empêche pas l'enregistrement du carnet ni la lecture du cours.
- Une récompense gagnée reste acquise après une période d'absence.

## 11. Direction artistique et accessibilité

### 11.1 Identité visuelle **[PROPOSÉ]**

**« Laboratoire d'exploration scientifique, avec la satisfaction d'une campagne de jeu vidéo. »** Univers visuel : cartes stellaires/territoires stylisés, objets scientifiques, lignes de trajectoire, reliefs légers et détails animés. La sobriété de lecture des cours prime sur les effets. Références de sensation : *carte d'aventure + bureau de labo + cabinet de curiosités* ; ne pas reproduire l'interface d'un jeu existant.

- **Fond** : bleu nuit/anthracite ; **accents** : cyan, violet doux, ambre pour les découvertes.
- **Couleurs de succès** : Bronze/Argent/Or, avec texte et pictogrammes pour éviter le code couleur seul.
- **Typographie** : une police lisible pour l'interface et une monospace pour les données/code.
- **Motion** : animations courtes à l'obtention d'une médaille, désactivables ; pas de pluie permanente de particules.
- **Composants** : cartes de monde, nœuds d'expérience, barre XP, badge, panneau de simulation, journaux de mesures, vignettes du musée.

### 11.2 Accessibilité et responsive

Clavier complet, focus visible, contrastes WCAG AA visés, libellés accessibles, alternatives texte aux visualisations importantes, option de réduire les animations, graphique avec représentation tabulaire lorsque pertinent, sous-titres/transcriptions pour futurs médias. Sur téléphone : lecture et consultation complètes ; édition lourde d'une simulation signalée comme plus confortable sur ordinateur, **sans bloquer les autres fonctions**.

## 12. Sécurité, confidentialité, fiabilité et performances

- **Authentification** : mot de passe robuste ou fournisseur d'identité ; cookies `Secure`, `HttpOnly`, `SameSite` adaptés et protection CSRF.
- **Autorisation** : droits par utilisateur sur notes, progressions, preuves, médias et repos associés ; aucune URL privée exposée par inadvertance.
- **GitHub** : GitHub App à permissions minimales si intégration avancée ; validation `state`/PKCE si applicable, secrets chiffrés, rotation et révocation ; signatures de webhooks vérifiées ; déduplication par ID de livraison.
- **Contenu** : Markdown/MDX rendu avec composants autorisés ; refuser l'exécution de scripts non approuvés ; CSP stricte et contrôle des liens.
- **Simulations** : les workers limitent les blocages UI ; ne pas promettre que WASM est une sandbox suffisante contre tous les abus ; ne pas exécuter des binaires arbitraires non fiables.
- **Fichiers** : taille et type MIME contrôlés, stockage séparé des fichiers uploadés, URL signées si contenu privé, suppression/export possibles.
- **Données** : sauvegarde PostgreSQL chiffrée, test de restauration, journal d'erreurs sans tokens, politique de conservation et suppression de compte.
- **Fiabilité** : objectif initial de 99 % de disponibilité mensuelle hors maintenance planifiée **[PROPOSÉ]** ; pas de dépendance critique à GitHub pour consulter les notes.
- **Performance** : objectif initial LCP < 2,5 s sur connexion convenable ; interaction courante < 200 ms hors calcul de simulation ; chargement différé des moteurs lourds ; virtualisation de galeries si nécessaire. Ce sont des **cibles**, pas des mesures acquises.
- **Observabilité** : métriques techniques, logs corrélés par requête, erreurs front collectées sans contenu de carnet ni code privé.

## 13. Contenu versionné et frontières avec le chantier pédagogique

### 13.1 Forme d'un manifeste d'expérience

```json
{
  "id": "experiment-example",
  "worldId": "world-example",
  "title": "[Titre pédagogique à renseigner]",
  "summary": "[Résumé à renseigner]",
  "prerequisites": [],
  "estimatedMinutes": 45,
  "skills": [],
  "lessonRef": "lessons/experiment-example.mdx",
  "simulation": { "runtime": "none", "manifestUrl": null },
  "tiers": {
    "bronze": { "criteriaRef": "..." },
    "silver": { "criteriaRef": "..." },
    "gold": { "criteriaRef": "..." }
  },
  "museumEligible": true
}
```

Cet exemple est un **schéma illustratif**, pas un cours réel. Les durées et noms ne sont pas des décisions pédagogiques. Le backend et le front valident le schéma, son unicité, les prérequis et la compatibilité des versions. La conversation « cours » est propriétaire du **quoi apprendre** ; la conversation présente est propriétaire du **comment l'expérience est proposée, vécue et suivie dans le logiciel**.

### 13.2 Workflow de contenu

1. Le chantier pédagogique définit les mondes/expériences/boss/compétences dans un fichier structuré.
2. Le dépôt `content/` reçoit ce fichier sans modifier le code des pages.
3. Une CI valide nombre, identifiants, dépendances, descriptions et liens.
4. Une prévisualisation permet de voir le monde avant publication.
5. Les versions publiées restent compatibles avec la progression existante ; une migration documentée traite les ruptures.

## 14. MVP : périmètre réel et démonstration attendue

### 14.1 MVP 0 — « boucle jouable »

**Objectif :** prouver la sensation du produit avec **un monde fictif, deux expériences fictives et un boss fictif**, sans se faire passer pour le parcours pédagogique final. Fonctionnalités : authentification simple ou mode local de test, accueil, carte de progression, atelier avec une simulation visuelle JS préfabriquée, validation manuelle Bronze, attribution XP idempotente, une note de carnet, publication d'une vignette au musée, persistance et tests de parcours. **Critère de succès :** un utilisateur démarre, manipule, valide, voit son XP évoluer et retrouve un artefact dans le musée après déconnexion/reconnexion.

### 14.2 MVP 1 — « Academy utilisable »

Catalogue configurable, 12 mondes/69 expériences/12 boss **sous réserve du contenu livré**, arbre de dépendances, Argent/Or, quêtes, succès, carnet avancé, galerie et lien GitHub lecture seule / manuel. Un premier module WASM peut être intégré **lorsqu'un moteur réel est disponible**. Aucun besoin d'attendre tous les contenus pour livrer le produit.

### 14.3 V2 — « atelier connecté »

GitHub App + webhooks et preuves suggérées, publication de bundles WASM versionnés via CI, visualisations comparatives, partage public à la carte, administration des contenus, export amélioré et statistiques d'apprentissage personnelles.

## 15. Backlog fonctionnel pour Codex

**Notation :** P0 = nécessaire à la boucle jouable ; P1 = nécessaire à la première Academy utilisable ; P2 = enrichissement. Taille **S/M/L** = faible/moyenne/forte complexité estimée, non un engagement de délai. Les tickets sont volontairement petits et ont un résultat vérifiable.

| ID | Priorité | Taille | Ticket / résultat observable | Dépendances |
|---|---|---|---|---|
| SA-001 | P0 | S | Initialiser monorepo TypeScript, scripts dev/build/test/lint | — |
| SA-002 | P0 | M | Docker Compose local : web, API, PostgreSQL, migrations | SA-001 |
| SA-003 | P0 | S | Design tokens, layout, navigation, thème et mode réduit | SA-001 |
| SA-004 | P0 | M | Définir schéma de catalogue + fixtures fictives | SA-001 |
| SA-005 | P0 | M | Créer modèle de données et migrations de progression | SA-002,004 |
| SA-006 | P0 | M | Session/authentification et endpoint `/me` | SA-005 |
| SA-007 | P0 | M | Moteur des prérequis, états de nœud et tests unitaires | SA-004,005 |
| SA-008 | P0 | M | Page Campagne (carte/liste) et navigation vers un nœud | SA-003,007 |
| SA-009 | P0 | M | Page Atelier : rendu des blocs d'une expérience fictive | SA-003,004 |
| SA-010 | P0 | M | Composant simulation Canvas JS (run/pause/reset/paramètre) | SA-009 |
| SA-011 | P0 | M | Validation Bronze + registre d'XP idempotent | SA-005,007,009 |
| SA-012 | P0 | M | Carnet : créer/modifier/retrouver une note | SA-005,009 |
| SA-013 | P0 | M | Musée : créer et afficher une pièce avec miniature | SA-005,010 |
| SA-014 | P0 | S | QG : reprendre, dernière victoire, XP, prochaine action | SA-008,011,013 |
| SA-015 | P0 | M | Test E2E complet de la boucle utilisateur + CI | SA-006…014 |
| SA-016 | P1 | M | Argent/Or et détail des critères par palier | SA-011 |
| SA-017 | P1 | M | Boss : validation, déblocage de monde et tests | SA-007,011 |
| SA-018 | P1 | M | Quêtes secondaires et récompenses plafonnées | SA-011 |
| SA-019 | P1 | M | Succès et catalogue de compétences | SA-011,016,017 |
| SA-020 | P1 | M | Import d'un catalogue réel et contrôle 12/69/12 | SA-004,007 |
| SA-021 | P1 | M | Connexion GitHub et sélection explicite d'un repo | SA-006 |
| SA-022 | P1 | S | Lier commit/URL de preuve à une expérience | SA-021 |
| SA-023 | P1 | M | Carnet : recherche, liens et export Markdown/JSON | SA-012 |
| SA-024 | P1 | M | Musée : versions, tags, recherche, état publié/brouillon | SA-013 |
| SA-025 | P1 | S | UX de reprise après absence, états vides et erreurs | SA-014 |
| SA-026 | P1 | M | SDK `SimulationAdapter` et chargement d'un module WASM préparé | SA-010 |
| SA-027 | P1 | M | Responsive mobile, clavier, accessibilité AA visée | SA-008,009,014 |
| SA-028 | P2 | L | GitHub App, webhooks signés et synchronisation résiliente | SA-021,022 |
| SA-029 | P2 | L | CI de publication d'artefacts WASM versionnés | SA-026,028 |
| SA-030 | P2 | M | Gestion de contenu/prévisualisation et migrations de catalogue | SA-020 |
| SA-031 | P2 | M | Comparaison de versions/paramètres dans le musée | SA-024,026 |
| SA-032 | P2 | M | Publication/partage public explicite d'une pièce | SA-024 |

### 15.1 Ordre de réalisation recommandé

**Lot A — Squelette (SA-001 à SA-006)** : démarrage local, UI et données.  
**Lot B — Première victoire (SA-007 à SA-011)** : campagne, atelier, simulation, Bronze/XP.  
**Lot C — Trace durable (SA-012 à SA-015)** : carnet, musée, accueil et E2E.  
**Lot D — Campagne complète (SA-016 à SA-020)** : paliers, boss, quêtes, compétences et import des vrais contenus.  
**Lot E — Intégrations (SA-021 à SA-027)** : GitHub léger, export, WASM et accessibilité.  
**Lot F — Évolutions (SA-028 à SA-032)** : automatisations fiables et partage.

**Principe de livraison :** chaque lot doit laisser un produit navigable. Ne pas lancer SA-028 (webhooks avancés) tant que SA-015 (boucle E2E) n'est pas vert.

## 16. Critères d'acceptation et Definition of Done

### 16.1 Scénarios métier incontournables

**A. Première victoire**  
Étant connecté, j'ouvre une expérience disponible, manipule un paramètre de simulation, enregistre une note, déclare Bronze accompli ; je vois `completed`, +100 XP une seule fois et le prochain nœud disponible selon les prérequis.

**B. Rechargement et idempotence**  
Après rafraîchissement ou reconnexion, mon état et ma note restent intacts. Répéter la validation Bronze n'ajoute pas d'XP supplémentaire.

**C. Liberté de progression**  
Je peux revenir sur un ancien nœud, réaliser Argent ou Or plus tard et entreprendre une quête annexe sans perdre ma progression ; aucune absence ne me sanctionne.

**D. Indépendance GitHub**  
Je peux finir une expérience et alimenter le musée sans GitHub. Si une connexion GitHub est révoquée, les médailles, notes et pièces restent présentes.

**E. Protection des données**  
Un utilisateur ne peut pas lire/modifier la note, les preuves privées ou les pièces non publiques d'un autre utilisateur, même en forgeant un ID API.

**F. Musée stable**  
Une pièce publiée reste consultable avec ses métadonnées et son artefact/version publiés, même si le lien de dépôt source change.

### 16.2 Definition of Done d'un ticket Codex

- Implémentation restreinte au périmètre et à ses dépendances.
- TypeScript strict ; contrats et validations d'entrée ; migrations reproductibles si DB touchée.
- Tests unitaires ou d'intégration pour les règles métier ; test visuel/E2E pour le parcours impacté.
- Vérification lint, typecheck, tests, build ; pas de secrets commités.
- États chargement/vide/erreur et accessibilité des éléments interactifs.
- README ou documentation ajustée ; commande de lancement et de vérification fournie.
- À la fin : fichiers modifiés, choix techniques, tests exécutés, limites connues et courte démonstration de la fonctionnalité.

## 17. Mesures de réussite **[PROPOSÉ]**

Ces indicateurs sont des instruments d'amélioration personnelle du produit, **pas une surveillance**. Ne pas enregistrer le contenu du code, les notes ou des URL privées dans l'analytics.

| Dimension | Mesure | Cible de conception |
|---|---|---|
| Première valeur | Un nouveau compte produit un premier résultat et valide Bronze | En une session de découverte |
| Boucles courtes | Expériences qui proposent un rendu visuel ou artefact | Grande majorité |
| Fiabilité | Double clic/refresh ne duplique pas les XP | 100 % des cas testés |
| Reprise | Retour sur la dernière activité après absence | En 1–2 clics |
| Progression | Au moins un nouvel accomplissement dans un cycle de 1–3 jours de pratique | Cible éditoriale, non obligation |
| Durabilité | Notes et musée récupérables via export/sauvegarde | Testé en préproduction |
| Accessibilité | Parcours central faisable au clavier et sur mobile hors édition lourde | Testé |

## 18. Décisions ouvertes et arbitrages

| Sujet | Proposition par défaut | Conséquence |
|---|---|---|
| Nom public | « Simulation Academy » ; « SimulationLabs » = écosystème | Branding et URLs |
| Compte | Auth classique ; GitHub optionnel | Ne bloque pas la première expérience |
| Langage du moteur de simulation | Déterminé avec le programme pédagogique | JS/WASM sont des *adaptateurs*, pas la matière enseignée |
| Catalogue détaillé | Importé depuis le chantier des cours | Aucun contenu scientifique fabriqué ici |
| Validation pédagogique | Auto-déclaration guidée en V1, preuves liées, contrôles facultatifs plus tard | Respect du refus d'une moulinette |
| Barème XP | Table du §4.2, facilement modifiable | À tester avec de vrais parcours |
| Carte de campagne | 2D stylisée + vue liste accessible | Évite un chantier 3D précoce |
| GitHub | Liaison lecture seule / preuve manuelle avant webhooks | Réduit permissions et complexité |
| Déploiement | Une instance Docker Compose + PostgreSQL | Itératif, VPS-compatible |
| Public | Usage personnel d'abord, multiutilisateur dans les schémas | Évite de reconstruire la persistance |

## 19. Premier brief Codex (copier dans un ticket)

> **Mission : SA-001 — Fondations Simulation Academy.** Crée un monorepo `pnpm` TypeScript comprenant `apps/web` (React + Vite), `apps/api` (Fastify), `packages/domain`, `packages/ui`, `packages/content-schema` et `packages/simulation-sdk`. Configure TypeScript strict, ESLint, Prettier, Vitest, scripts `dev`, `build`, `typecheck`, `lint`, `test`, un README avec lancement local et une CI GitHub Actions vérifiant ces scripts. N'implémente ni les cours pédagogiques ni la connexion GitHub ni un moteur WASM dans ce ticket. Fournis une page d'accueil minimaliste et `GET /api/health`. Respecte l'organisation du PDD, documente les décisions de structure et ne crée aucun secret. **Acceptation :** installation propre, lancement web+API, endpoint santé accessible, scripts de qualité verts.

## 20. Sources et garde-fous techniques

Ces liens guident l'implémentation et ne transforment pas les options proposées en décisions déjà prises :

- GitHub Apps vs OAuth Apps et permissions granulaires : https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/differences-between-github-apps-and-oauth-apps
- Bonnes pratiques GitHub App : https://docs.github.com/en/apps/creating-github-apps/about-creating-github-apps/best-practices-for-creating-a-github-app
- API WebAssembly navigateur : https://developer.mozilla.org/en-US/docs/WebAssembly/Guides/Using_the_JavaScript_API
- Documentation des contraintes des environnements Node dans navigateur (si étudiés en V2) : https://webcontainers.io/guides/browser-support

---

### Décision produit à protéger

**La réussite de Simulation Academy se mesure au nombre de choses passionnantes réellement construites et comprises, pas au nombre de pages cochées, de commits produits ou de jours consécutifs passés sur le site.**
