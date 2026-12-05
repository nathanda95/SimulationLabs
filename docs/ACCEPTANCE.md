# Recette globale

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


## Recette graphique du prototype
Ouvrir QG, reprendre expérience 03, modifier les paramètres, pause/reset, ajouter une note, cocher critères, valider Bronze, constater XP et déblocage, consulter musée, rafraîchir. Le prototype est une référence locale fictive ; l'application finale doit reproduire la boucle avec persistance serveur. Vérifier clavier, mobile, reduced motion et échec réseau.

## Gate de production post-MVP

Avant l’exposition du domaine, consigner les preuves de restauration DEP-003, l’audit DEP-005 et l’autorisation du Product Owner. Une recette locale ou isolée est possible avant ouverture.

| Contrôle | Preuve attendue |
|---|---|
| Production isolée | Démarrage reproductible, santé SQL/API/Nginx, persistance après recréation, absence d’exposition DB/API |
| Accès | Identité externe refusée sur site/API/bundles, double authentification du propriétaire, protections de session et origine simulée cloisonnée |
| Builds et versions | Matrices différentielles, promotion séparée, digest vérifié, historique conservé malgré panne ou suppression source |
| Reprise | Restauration DB+registre+bundle référencé testée ; candidat invalide ou migration incompatible traité sans rollback silencieux |
| Exploitation | Version active et échecs identifiables, rotation, seuil disque et reprise après reboot documentés dans DEP-004 |

Le partage public SA-032 reste conditionné à une décision explicite distincte sur la visibilité et l’origine. Aucun résultat de cette grille n’est acquis à la phase de spécification.

## Recette planétaire Beyond the Stars

Suivre la [recette VIS-001](tickets/VIS-001.md#tests-recette-et-preuves) sur une instance isolée. Vérifier les douze IDs, l’équivalence carte/liste, la navigation clavier et mobile, les états lisibles et le repli sans Canvas ou en mouvement réduit. Consigner les mesures et joindre les captures avant validation artistique.
