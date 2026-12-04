# Liens publics temporaires du musée

Une pièce reste privée. Son propriétaire sélectionne une version et crée un lien valable sept jours. Le lien affiché à la création est récupérable à cet instant. La base conserve son empreinte et la liste privée affiche la version et l’expiration. Le retrait est possible depuis la pièce. Une requête ultérieure vers le lien ou ses ressources est refusée après révocation ou expiration. Les fichiers déjà transférés ne peuvent pas être rappelés.

Le document public affiche le titre, la miniature connue et, si elle existe, la version Web épinglée. Le lecteur est servi par l’origine dédiée dans une iframe à origine opaque, sans stockage persistant ni pont vers la plateforme. L’état interactif repart des valeurs initiales au rechargement. Les liens ne donnent accès ni aux autres bundles ni à l’API privée.

## Activation Cloudflare sur Ubuntu

Les deux applications Access existantes gardent leurs politiques sur les chemins privés. Ajouter une exception publique uniquement pour `/s/*` sur chacune des deux destinations, `simulation-lab.nathanda95.fr` pour la page et `simulations.nathanda95.fr` pour les fichiers. Utiliser une exception de chemin dans l’application existante si disponible, ou une application Access plus spécifique au chemin avec l’action Bypass et Include Everyone. Si une règle de cache personnalisée s’applique à ces chemins, exclure ces chemins du cache. [Exceptions par chemin dans Access](https://developers.cloudflare.com/api/resources/zero_trust/subresources/access/subresources/applications/methods/update/).

Dans `/etc/cloudflared/config.simulationlabs.yml`, ajouter ces règles **avant** les deux entrées existantes sans filtre de chemin. Conserver leurs blocs `access.required: true` et leurs audiences actuelles. Les ports restent en boucle locale.

```yaml
  - hostname: simulation-lab.nathanda95.fr
    path: '^/s/[A-Za-z0-9_-]{43}$'
    service: http://127.0.0.1:18080
    originRequest:
      access:
        required: false
  - hostname: simulations.nathanda95.fr
    path: '^/s/[A-Za-z0-9_-]{43}/files/'
    service: http://127.0.0.1:18081
    originRequest:
      access:
        required: false
```

Conserver une copie du YAML, utiliser `sudoedit`, puis valider les règles et redémarrer le service uniquement si les correspondances sont correctes.

```bash
cfg=/etc/cloudflared/config.simulationlabs.yml
token=$(printf '%043d' 0)
sudo cp -a "$cfg" "$cfg.sa032.bak"
sudoedit "$cfg"
sudo cloudflared tunnel --config "$cfg" ingress validate
sudo cloudflared tunnel --config "$cfg" ingress rule "https://simulation-lab.nathanda95.fr/s/$token"
sudo cloudflared tunnel --config "$cfg" ingress rule "https://simulations.nathanda95.fr/s/$token/files/index.html"
sudo cloudflared tunnel --config "$cfg" ingress rule 'https://simulation-lab.nathanda95.fr/api/me'
sudo systemctl restart cloudflared
systemctl is-active cloudflared
```

Les deux premières URL doivent sélectionner les règles de chemin, la troisième la règle existante protégée. Sans session, le jeton fictif doit donner HTTP 404 sur les deux origines. L’API et un chemin hors partage sur l’origine de bundles restent protégés par Access. Le tunnel filtre les deux formes de chemin avant de relayer, et Nginx applique les mêmes limites.

## Recette sur le site

1. Dans le Musée, ouvrir une pièce ayant plusieurs versions. Sélectionner la première et ouvrir « Partager une version ». Créer le lien et le copier.
2. Ouvrir le lien dans une fenêtre privée, sans session Access. Vérifier le titre de la première version, l’absence de navigation et l’absence de description privée. Essayer aussi `/api/me` depuis cette fenêtre et vérifier qu’Access demande de s’authentifier.
3. Si la version contient un build jouable, ouvrir le même lien dans deux fenêtres indépendantes. Régler un paramètre dans la première, vérifier qu’il reste à sa valeur initiale dans la seconde, puis recharger la première.
4. Révoquer depuis le Musée, puis recharger les deux fenêtres. La page affiche « Partage indisponible » et toute nouvelle requête pour un fichier de ce partage échoue.
5. Pour retirer l’exposition, enlever les deux exceptions Access, restaurer le YAML sauvegardé, valider la configuration puis redémarrer `cloudflared`.
