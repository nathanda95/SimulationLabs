# VIS-003 — Identités des missions de synthèse

Les formes sont des interprétations décoratives des défis de synthèse du catalogue officiel 1.0.0. L’identité de la mission, ses critères et sa validation sont fournis par les données existantes. L’atelier présente l’installation et la progression des critères, puis affiche la confirmation lorsqu’elle est acquise.

| Boss | Installation | Lien avec la synthèse |
| --- | --- | --- |
| boss-01 | Confinement particulaire | Deux anneaux et un noyau sur des axes distincts évoquent les trajectoires d’un système de particules. |
| boss-02 | Chambre gravitationnelle | Des lignes convergent autour d’une masse et rendent perceptible la géométrie des forces. |
| boss-03 | Circuit des générations | Les boucles d’essai se superposent autour d’une trajectoire en amélioration. |
| boss-04 | Couloir neuronal | Plusieurs entrées rejoignent un étage intermédiaire, puis une sortie. |
| boss-05 | Secteur hors entraînement | Un parcours par paliers traverse des obstacles avec des zones de mesure. |
| boss-06 | Arène heuristique | Différents agencements se détachent d’une grille de comparaison. |
| boss-07 | Passage temporel | La fenêtre de traversée coupe plusieurs voies parallèles. |
| boss-08 | Biosphère autonome | Des ramifications cohabitent dans un habitat fermé. |
| boss-09 | Relais de coopération | Des relais symétriques échangent des signaux à travers un nœud commun. |
| boss-10 | Banc hydrodynamique | Un profil fuselé évolue dans des lignes de courant. |
| boss-11 | Ascension instrumentée | Une succession d’appuis rejoint une paroi dont le relief varie. |
| boss-12 | Observatoire du vivant | Une enceinte réunit plusieurs compartiments pour comparer les niches. |

Les douze formes vectorielles sont originales et intégrées dans `apps/web/src/campaign/boss-presentation.tsx`. Elles réutilisent un cadre de repérage, un dégradé local et un tracé à deux épaisseurs. Elles ne requièrent ni chargement d’image ni animation. Le nom de l’installation est textuel dans le panneau de présentation. Les IDs de fixture gardent leur repère générique.

[Planche des douze installations](../recette/vis-003/planche-boss.png)
