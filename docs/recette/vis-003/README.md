# VIS-003 — Recette des boss, récompenses et audio

- [Planche des douze boss](planche-boss.png)
- [Briefing et checklist du boss du monde 01](briefing.png)
- [Récompense et monde débloqué](recompense-boss.png)
- [Réglages audio sur ordinateur](audio-1440.png) et [mobile](audio-390.png)
- [Démonstration audiovisuelle](audio-demonstration.webm)

Sur une instance isolée et un compte fictif, ouvrir un atelier de boss accessible. Cocher ses critères et confirmer la synthèse. Le dialogue présente le résultat et les nouveaux jalons renvoyés par le serveur. Suivre le lien vers le monde débloqué si disponible. Fermer avec Continuer ou Échap, puis actualiser. La synthèse reste validée et la récompense ne se rouvre pas.

Ouvrir les paramètres et activer le son avant d’utiliser « Écouter un effet ». Régler séparément volume général, effets et ambiance. Parcourir la galaxie, sélectionner une anomalie et effectuer une validation pour écouter les signatures au fil de l’interface. Activer le mode silencieux, masquer l’onglet et actualiser pour vérifier l’arrêt ou la persistance des préférences. Avec le mouvement réduit, les dialogues restent utilisables au clavier.

Captures du boss réalisées dans Chromium avec le catalogue officiel 1.0.0 et des réponses fictives. Délai du clic à l’ouverture du premier dialogue dans cette recette locale, 97 ms à 1440 px et 79 ms à 390 px en mouvement réduit. Ces deux observations ne mesurent ni la production ni le délai serveur. Voir aussi la [direction des boss](../../visual/BOSS_DIRECTION.md) et la [direction sonore](../../visual/AUDIO_DIRECTION.md).

En Chromium local, entre le clic sur « Écouter un effet » après activation du son et la demande de démarrage du premier oscillateur, le délai mesuré est de 1,8 ms à 1440 px et 2,4 ms dans une émulation tactile à 390 px. Ce relevé mesure la planification côté navigateur, hors latence matérielle. L’application télécharge 0 octet de fichier audio. Le test Playwright vérifie la libération des oscillateurs et l’absence de création du contexte avant consentement ou en mode silencieux au chargement.
