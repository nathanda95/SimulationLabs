# Exploitation de Showcase

Showcase utilise une image statique et un projet Docker Compose dédiés. La cible Ubuntu écoute sur `127.0.0.1:18082`. Le domaine prévu est `showcase.nathanda95.fr`. L’Académie et l’origine privée des simulations conservent leurs services et leurs règles d’accès.

## Construire et vérifier

```bash
docker build -f infrastructure/showcase/Dockerfile -t showcase-check .
infrastructure/showcase/smoke.sh showcase-check
```

Le build copie les sources Showcase, les seules sources Web partagées qu’il importe et les packages nécessaires. Le vérificateur de sortie refuse les répertoires et formats inattendus, les sourcemaps, les marqueurs d’origine privée et les médias qui ne correspondent pas au manifeste. Le WASM approuvé est Balise orbitale 1.0.0. Les JS, CSS et polices sont générés par le build séparé. Le contrôle par motifs complète la revue des sources et des images. Il ne constitue pas un détecteur général de données privées.

L’image s’exécute avec un utilisateur non privilégié, un système de fichiers en lecture seule et un espace temporaire en mémoire. Le réseau bridge dédié désactive le masquerading et ne rejoint aucun réseau de l’Académie. La configuration HTTP sert des fichiers locaux. Elle n’utilise aucun service amont, volume privé ou secret applicatif. La connexion à une API de l’Académie est exclue du code Showcase et de sa CSP. Le limiteur Nginx est appliqué par pair TCP, donc les visiteurs relayés par le tunnel peuvent partager son quota.

## Canal et promotion

Le workflow **Showcase** vérifie puis publie sur un push de `main` qui concerne Showcase. L’image porte le tag `sha-<commit>`, et le résumé de l’exécution donne la référence par digest. Les changements sur un composant effectivement partagé déclenchent les deux chaînes concernées. Les changements limités à un importeur du lockfile sont attribués à ses consommateurs. Une modification de la résolution commune ou une base Git inconnue déclenche une vérification conservatrice.

Sur l’hôte, employer l’identité Docker autorisée à lire le paquet et passer le digest retenu. La promotion utilise uniquement le projet et l’état Showcase. Le workflow ne déclenche aucune action chez Cloudflare ni sur l’hôte.

```bash
python3 infrastructure/showcase/promote.py \
  --state-dir /var/lib/simulationlabs-showcase \
  --image 'ghcr.io/nathanda95/simulationlabs-showcase@sha256:<digest>'

curl -fsS -o /dev/null http://127.0.0.1:18082/healthz
```

La commande attend le healthcheck avant d’inscrire l’image active. Si le candidat échoue, elle restaure automatiquement l’image saine précédente quand elle est disponible. L’état journalise le candidat, les digests et la phase. Une interruption peut être reprise avec le même digest. Si une restauration échoue, consulter `showcase.json` et les journaux du projet Showcase avant de reprendre.

```bash
python3 infrastructure/showcase/promote.py \
  --state-dir /var/lib/simulationlabs-showcase \
  --rollback
```

## Première mise en ligne

Après validation de SHOW-005 et autorisation explicite, vérifier l’image promue sur la boucle locale, puis ajouter uniquement la route du nouveau domaine au tunnel existant. Cette route cible `http://127.0.0.1:18082`. Conserver les entrées, DNS, règles Cloudflare Access et mécanismes d’authentification de l’Académie et des simulations privées.

Depuis un navigateur vierge, vérifier l’accès à Showcase sans compte, la démo, le chargement WASM et la 404. Vérifier également que les pages et routes non publiques de l’Académie et des simulations nécessitent toujours leurs contrôles existants. Pour les chemins Showcase `/api/`, `/admin` et `/simulations/`, confirmer une 404 sans redirection vers un service privé. Relever les erreurs navigateur et la destination des requêtes. En cas d’incident, restaurer le digest sain avec la procédure précédente. Le canal n’a pas encore été activé sur l’hôte de production.
