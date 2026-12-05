# Beyond the Stars — Direction artistique

Simulation Academy V1.1 fait de la campagne Singularity un parcours d’exploration scientifique. La découverte d’un monde, l’achèvement d’une expérience et la résolution d’un défi de synthèse doivent être perceptibles dans l’univers. L’atelier et les cours restent des espaces de lecture et de travail.

## Composition et langage visuel

- Conserver le laboratoire spatial sombre, la carte au centre, le cyan pour les repères interactifs, le violet pour les accents et les couleurs de récompense du [design system Singularity](../DESIGN_SYSTEM.md). Garder le [prototype validé](../prototype/index.html) comme référence de hiérarchie et de navigation.
- Construire la profondeur avec des plans d’étoiles, des nébuleuses discrètes, un éclairage directionnel et des trajectoires lisibles. Réserver les effets holographiques aux signaux utiles. Garder les textes et cibles interactives sur des surfaces contrastées.
- Donner aux mondes des silhouettes, matières, reliefs, atmosphères et éclairages reconnaissables. Choisir les phénomènes selon le thème scientifique du catalogue. Garder cette identité à tous les stades, en modifiant par exemple l’activité orbitale, les signaux ou les stations. Fournir une étiquette textuelle pour chaque état.
- Traiter le voyage comme une approche scientifique, avec une sonde, un véhicule ou un symbole cohérent. Donner davantage de relief à la première découverte. Respecter les connexions réelles du catalogue.
- Mettre en scène les boss comme des défis de synthèse. Une anomalie, une installation ou un phénomène peut incarner le défi. Les activités facultatives peuvent prendre la forme de satellites, stations ou signaux, avec une présence visuelle secondaire.
- Réserver les effets les plus marqués aux événements majeurs. Donner à l’audio une palette discrète et cohérente, silencieuse par défaut, avec des équivalents visuels ou textuels pour toutes les informations.

Écarter l’esthétique de dashboard générique, les sphères différenciées uniquement par leur teinte, les dégradés sans fonction, le néon continu, les caricatures, les placeholders et les sons répétitifs. Utiliser des références pour étudier composition, matière ou lumière et créer des ressources originales.

## Accessibilité et qualité

Conserver des commandes HTML accessibles, un focus visible, des intitulés explicites, la navigation clavier et des alternatives à la scène graphique. Vérifier le contraste selon le design system, les largeurs de 320 et 390 px, les états de chargement, d’erreur et de contenu vide. Le réglage système `prefers-reduced-motion` prime sur les effets de confort. Les cinématiques sont immédiatement passables. La scène doit se simplifier sur les appareils modestes et offrir un repli statique utilisable.

## Ressources et validation

Intégrer les ressources à l’interface et les servir depuis une origine maîtrisée, sans CDN tiers requis ni service payant. Suivre les conventions du dépôt pour classer planètes, atmosphères, espace, satellites, anomalies, boss, récompenses et audio. Pour chaque ressource non triviale, tracer origine, licence, fonction, format, contraintes techniques et procédure de génération le cas échéant dans le registre d’assets. Privilégier les créations originales ou procédurales, les formats optimisés et des poids compatibles avec le mobile. Éviter les fichiers lourds inutiles dans Git.

VIS-001 produira les douze fiches à partir du catalogue officiel et documentera le choix du moteur dans une ADR après comparaison. La recette visuelle inclura une planche comparative, les écrans intégrés et des mesures sur ordinateur et mobile. Le Product Owner valide la qualité artistique finale.
