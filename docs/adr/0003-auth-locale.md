# ADR-0003 — Authentification locale

SA-006 · 1er décembre 2026 · décision soumise à validation.

- Un opérateur crée les comptes avec la commande locale `auth:create-account`. Le courriel est normalisé. Le mot de passe est lu sur l’entrée standard et conservé sous forme de hash scrypt avec sel aléatoire dans une table de credentials séparée. Le profil HTTP expose uniquement `id`, `email` et `displayName`.
- Chaque connexion crée un jeton aléatoire de 256 bits. PostgreSQL conserve son empreinte SHA-256, le propriétaire et l’échéance. L’expiration absolue est de sept jours, sans renouvellement par lecture. Une nouvelle connexion remplace la session présentée. Le logout supprime la session côté serveur et efface le cookie.
- Le cookie est `HttpOnly`, `SameSite=Lax`, `Path=/`, sans attribut `Domain`. Par défaut, il est `Secure` et préfixé `__Host-`. Le Compose de développement sur boucle locale utilise HTTP et désactive `Secure` pour ce seul environnement. Les réponses d’authentification utilisent `Cache-Control: no-store`.
- Protection CSRF : chaque requête POST de connexion ou déconnexion doit présenter une origine exactement égale à `AUTH_ORIGIN`. Les origines absentes ou étrangères sont refusées. Le navigateur passe par le proxy même origine de Vite en développement. En HTTP local via Compose, utiliser `127.0.0.1` et le port web configuré.
- La connexion vérifie les entrées avec Zod, retourne une erreur générique pour un compte inconnu ou un mot de passe incorrect, et limite les tentatives à cinq par minute et par adresse IP dans le processus Fastify. Cette limite est locale au processus. Une configuration de proxy ou de déploiement distribué devra définir le traitement de l’adresse client et du stockage du compteur.
- La garde charge l’identité depuis la session active. Les routes privées doivent ensuite utiliser cet identifiant serveur pour appeler le dépôt de SA-005. L’API santé peut être lancée sans PostgreSQL.
