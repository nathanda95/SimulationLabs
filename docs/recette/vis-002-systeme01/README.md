# VIS-002-G — Recette du système planétaire pilote

Les captures utilisent le catalogue officiel 1.0.0 et des états fictifs en navigateur. Aucun compte réel n’a été utilisé. Dans les captures, la première expérience est maîtrisée, la deuxième terminée, la troisième en cours et la quatrième disponible. Les suivantes sont verrouillées.

- [Carte galactique](galaxie.png) → [transition](transition.png) → [système du monde 01](systeme.png).
- [Planche des six installations](planche.png).
- [Zoom et recentrage](zoom.png), [routes et prérequis](prerequis.png), [vue mobile](mobile.png).

Sur une instance locale isolée avec le manifeste 1.0.0, ouvrir `/campaign` et entrer dans Donner vie à des pixels. Vérifier la transition, le parcours principal, la sélection d’une station et le détail. Tester le zoom, le recentrage et le retour à la vue globale, puis la liste et les contrôles clavier. Afficher tous les prérequis pour examiner les six dépendances du boss et les six branches facultatives. L’état d’une activité annoncée ou verrouillée continue de bloquer l’ouverture de son atelier. Sur écran tactile, les boutons contrôlent le zoom et la carte se déplace par glissement. La liste s’ouvre par défaut à 390 et 320 px.

Échantillon Chromium local 159.0.8154.6 sur WSL, à 1600 × 1000 et à 390 × 844 avec DPR 2 et mouvement réduit. Intervalle de trame p95 de 16,7 ms sur ordinateur et 16,8 ms sur mobile émulé, sur environ une seconde. Mesures de ressources graphiques encodées de 346 294 et 263 578 octets pour le système et ses sept illustrations. Aucun contexte WebGL supplémentaire. Le test ne mesure ni téléphone physique ni réseau mobile.

[Direction artistique et provenance](../../visual/SYSTEMES_PLANETAIRES.md).
