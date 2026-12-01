# ADR-0006 — Bundles OCI versionnés et registre local

Statut : accepté le 1er décembre 2026 · DEP-008.

Retenir GHCR privé comme stockage durable et un volume indépendant comme copie servie. Identifier chaque version par nœud, SHA complet et digest ; autoriser la résolution du dernier bon via un registre atomique et les consultations historiques par version. Cela découple les bundles de l’image React et des artefacts CI temporaires. La rétention protège les références du musée et des sauvegardes. Le coût est de maintenir provenance, réconciliation et politique de conservation. Voir [publication](../experiences/PUBLICATION.md).
