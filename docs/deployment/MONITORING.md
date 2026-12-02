# Supervision locale

DEP-004 ajoute un diagnostic JSON privé, un contrôle systemd toutes les cinq minutes et une rotation dédiée aux conteneurs. Aucun port de supervision n’est ouvert.

## Lire l’état

Renseigner dans le fichier opérateur `/etc/simulation-labs/deploy.env` les chemins et seuils suivants. Les valeurs proposées sont ajustables. Le dossier Docker se vérifie avec `docker info --format '{{.DockerRootDir}}'`.

```dotenv
DOCKER_STORAGE=/var/lib/docker
MONITOR_DISK_PERCENT=85
MONITOR_MAX_BACKUP_HOURS=48
MONITOR_MAX_CHECK_MINUTES=10
```

Installer les unités `simulationlabs-monitor.service` et `simulationlabs-monitor.timer` avec celles du déploiement. Valider leur syntaxe, puis lancer un contrôle ponctuel avant d’activer le timer. Le code de sortie est 0 si le diagnostic est sain, 1 si un seuil ou service requiert une intervention, et 2 si le diagnostic est indisponible.

```bash
sudo systemctl start simulationlabs-monitor.service
sudo journalctl -u simulationlabs-monitor.service -n 10 --no-pager
systemctl list-timers 'simulationlabs-*'
```

Le diagnostic indique la release active et la précédente, l’état des conteneurs et migrations, le dernier contrôle des deux flux, les versions disponibles, l’âge de la sauvegarde et l’espace disque pour Docker, le registre, les sauvegardes et l’état. Le seuil d’âge compare les archives chiffrées présentes et ne remplace pas une restauration de contrôle.

## Diagnostiquer un échec

- **Compilation et publication** : consulter les workflows CI et Simulations sur GitHub Actions pour le SHA concerné.
- **Récupération ou démarrage** : lire `sudo journalctl -u simulationlabs-deploy@platform.service -u simulationlabs-deploy@simulations.service -n 60 --no-pager`. Les fichiers d’état `platform-history.json` et `simulations-history.json` conservent jusqu’à 200 changements d’état ou de release.
- **Conteneurs** : consulter `docker compose ps -a` et `docker compose logs --tail 50 api` depuis la configuration du projet. Les conteneurs de production utilisent le pilote `local` avec au plus trois segments de 10 Mio. Le journal des unités suit la rétention de journald configurée sur l’hôte.
- **Disque ou sauvegarde** : vérifier le montage de destination, corriger la place disponible et relancer une sauvegarde vérifiée. Le diagnostic ne purge aucun volume ni aucune version installée.
- **Après redémarrage** : les conteneurs principaux utilisent `unless-stopped`. Les timers de déploiement relisent l’état persistant. Le contrôle `Persistent=true` rattrape une échéance manquée. Vérifier le retour à l’état sain avec les commandes ci-dessus.

Le journal et le code de sortie constituent le canal d’alerte local. Partager uniquement les résultats utiles à la recette. Les fichiers d’environnement, les jetons et les URLs de capacité restent hors des rapports.
