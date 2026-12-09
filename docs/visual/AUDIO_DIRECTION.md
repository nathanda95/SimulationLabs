# Direction sonore — Beyond the Stars

Les sélections et déplacements utilisent des motifs courts proches d’un instrument de bord. Le voyage descend dans le registre grave, puis l’arrivée et la découverte remontent. L’anomalie emploie trois notes dont la dernière redescend. Les validations de boss et les déblocages utilisent quatre notes triangulaires. L’ambiance de campagne est une nappe grave modulée et facultative.

Les motifs originaux sont définis dans `apps/web/src/audio/sound-cues.ts`. Un seul effet est joué à la fois, avec au plus une demande en attente d’activation. Les oscillateurs sont libérés après lecture ou interruption. L’ambiance est réservée à la scène de campagne et s’arrête quand elle est quittée ou que l’onglet est masqué. Les réglages locaux dissocient le volume général, les effets et l’ambiance. Toutes les informations d’interface ont un équivalent visuel.

Le son est désactivé à l’installation. Une activation explicite et un geste autorisé par le navigateur permettent de créer le contexte audio. Le refus d’autoplay laisse les parcours utilisables. Les oscillateurs sont générés avec Web Audio, avec zéro octet de fichier audio à télécharger dans le produit.

La [recette VIS-003](../recette/vis-003/README.md) contient les captures, la démonstration et la procédure de vérification.
