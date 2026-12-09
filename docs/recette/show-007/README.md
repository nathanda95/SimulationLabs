# SHOW-007 — Recette de la démo immersive

[Aperçu vidéo](parcours.webm) · [Galaxie](galaxie.png) · [Voyage](voyage.png) · [Système](systeme.png) · [Atelier](atelier.png) · [Récompense](recompense.png) · [Musée](musee.png) · [Mobile](mobile.png)

Ouvrir `http://127.0.0.1:18084/demo/` sur le conteneur de recette ou `http://127.0.0.1:4188/demo/` sur l’aperçu Vite. La version anglaise utilise `/en/demo/`. Choisir Nacre, lancer le voyage et sélectionner **Champ d’ondes**. Le lien **Tester directement la simulation** ouvre le même atelier sans voyage.

1. Charger la simulation, démarrer ou avancer d’un pas et modifier les sources, l’amplitude et l’amortissement.
2. Valider l’activité fictive. Vérifier le Bronze, les 100 XP de démo et le déblocage d’Écho.
3. Dans le musée, comparer les deux versions de la création puis ouvrir l’un des réglages.
4. Actualiser et changer de langue, puis réinitialiser. Écho redevient verrouillé et le musée se vide.

Nacre est le système complet avec trois expériences, une quête et un boss. L’atelier du champ d’ondes constitue le parcours jouable. Les autres activités servent à montrer les états et les prérequis, et les autres mondes accessibles illustrent le voyage. L’ancienne récompense de la balise ne valide pas cette activité.

## Provenance et isolation

Les douze portraits, la caméra, le calcul des routes, les visuels des stations et la cinématique sont issus de VIS. Les titres, activités et états de démo sont fictifs. L’atelier original ne reprend aucun exercice ni réalisation personnelle.

**Champ d’ondes 1.0.0** est une simulation technique indépendante. Le WebAssembly calcule la mise à jour du champ sur une grille de 144 × 88. Le navigateur en affiche l’amplitude et le signe, limite la cadence à 30 mises à jour par seconde et suspend le calcul quand l’onglet est masqué. Le module est chargé au clic et son seul export est `advance`. La source WAT est dans `apps/showcase/src/demo/wave-field-1.0.0.wat`. SHA-256 `50aaf20f19890a418fd83f063a6a3ea6aa2bd49216c10e3e92dcf8707f4c4dac`. Le manifeste de build autorise ce seul module. La balise historique reste documentée et son WASM ne fait pas partie de cette image.

La progression est stockée sur l’origine Showcase. Elle reste utilisable en mémoire si le navigateur refuse le stockage. La recette vérifie que la réinitialisation conserve les clés sans rapport avec la démo et qu’aucune requête ne part vers l’Académie.

## Mesures et contrôles

Chromium a couvert le voyage animé, l’accès direct au simulateur, les routes verrouillées, la liste tactile, le clavier à 320 px, la préférence de mouvement réduit, un WASM absent puis invalide, le réessai, la médaille, le musée, la persistance et la remise à zéro. Les captures et la vidéo proviennent du conteneur de recette.

La carte d’accueil a chargé environ 821 ko de ressources encodées sur la boucle locale Nginx, avec les douze portraits. Le module WASM et le rendu de cours sont différés. En Chromium local à 320 px, l’intervalle médian de 43 trames échantillonnées sur le champ d’ondes était de 33 ms. Ces mesures n’incluent ni un téléphone réel ni un réseau de production.

La suite Academy a passé neuf tests PostgreSQL et sept parcours navigateur après la mutualisation de la cinématique. Le test éditorial reste associé à sa fixture dédiée.
