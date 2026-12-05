# ADR-0009 — Projection planétaire calculée et lecture hybride

Statut · proposé avec VIS-001, le 5 décembre 2026.

## Contexte

La campagne React expose simultanément douze destinations et la fiche affiche au plus un monde. Il faut préserver les routes, les contrôles clavier et les états serveur. Le rendu doit rester disponible sans accélération graphique.

| Option | Coût et capacité pour VIS-001 |
| --- | --- |
| WebGL direct et shaders | Rotation et éclairage continus, caméra 3D possible. Demande une surface WebGL, des chemins de compilation et de perte de contexte, et des profils GPU sur mobiles. |
| Three.js | Donne caméra, matériaux et scène. Le matériau procédural et la composition des contrôles HTML restent à développer, avec une dépendance et un chargement supplémentaires. |
| React Three Fiber | Intègre une scène Three.js au modèle React. Ajoute cette abstraction, une dépendance à Three.js et les mêmes besoins de qualification GPU. |
| Canvas 2D et génération continue | Contrôle du cycle de vie, aucun moteur supplémentaire. Calculer le bruit de matière, la lumière et les nuages pour chaque pixel à chaque image coûte du temps CPU. |
| Prérendus fixes | Disponibles partout, légers et faciles à recetter. La surface reste immobile. |
| Hybride prérendu et Canvas 2D | Les mêmes projections donnent les portraits et une séquence de rotation. Un seul atlas différé en détail. Éclairage et caméra sont précalculés. |

## Décision proposée

Calculer hors ligne une projection de sphère 3D avec des matières procédurales, un terminateur et une atmosphère. Exporter petites images, portraits et atlas WebP. La carte et la liste utilisent les petites images. Le détail charge un portrait puis, en mode animé et visible, dessine un atlas de rotation avec Canvas 2D. Le portrait reste utilisable avec Canvas indisponible, contexte perdu, mobile ou mouvement réduit. Le prototype du générateur a été évalué sur les premières matières et étendu aux douze mondes après vérification des tailles. La comparaison WebGL/Three.js/R3F est qualitative. Aucun prototype concurrent sur GPU n’a été mesuré.

Le résultat répartit le coût sur le temps de génération et le décodage du monde sélectionné, sans dépendance de rendu en production. En contrepartie, l’atlas est plus lourd qu’un portrait, limite le nombre d’images et exclut une orientation interactive arbitraire. VIS-002 pourra déplacer la scène autour des portraits avec ses propres transitions. Un besoin de caméra volumétrique justifierait de rouvrir cette décision.

Voir [architecture du rendu](../visual/RENDERING_ARCHITECTURE.md) et [provenance des assets](../visual/ASSET_LICENSES.md).
