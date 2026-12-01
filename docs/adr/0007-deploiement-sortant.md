# ADR-0007 — Déploiement tiré par le serveur

Statut : accepté le 1er décembre 2026 · DEP-002.

GitHub Actions valide et publie sur main ; l’hôte lit GHCR en sortie via service et timer systemd, cadence initiale deux minutes. Plateforme et simulations ont leurs propres promotions, avec verrous et dernier bon durable. Ce choix évite une connexion SSH entrante et un runner permanent. La convergence n’est pas instantanée ; télémétrie, reprise idempotente et contrôle de compatibilité DB sont requis. Voir [CI/CD](../deployment/CI_CD.md).
