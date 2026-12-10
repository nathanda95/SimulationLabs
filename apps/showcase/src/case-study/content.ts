import { local } from '../language';

export const repository = 'https://github.com/nathanda95/SimulationLabs';
const reference = `${repository}/blob/d786cf4d1ddcc296c4ebc8e892f6a4455afc89f4/`;
export const source = (path: string) => reference + path;

export const academy = [
  local('React · Campagne et atelier', 'React · Campaign and workshop'),
  local('Fastify · Catalogue et règles', 'Fastify · Catalogue and rules'),
  local(
    'PostgreSQL · Sessions et progression',
    'PostgreSQL · Sessions and progress',
  ),
];

export const showcase = [
  local('React/Vite · Vitrine et démo', 'React/Vite · Site and demo'),
  local('Ressources statiques approuvées', 'Approved static assets'),
  local(
    'Progression fictive dans le navigateur',
    'Fictional progress in the browser',
  ),
];

export const delivery = [
  {
    label: local('Plateforme académique', 'Academy platform'),
    steps: [
      local('Contrôles qualité et navigateur', 'Quality and browser checks'),
      local('Images Web et API', 'Web and API images'),
      local('Promotion coordonnée', 'Joint promotion'),
    ],
    note: local(
      'Le serveur récupère les deux images et les active après vérification de leur santé. Le retour à la paire précédente dépend de la compatibilité des données.',
      'The server pulls both images and activates them after health checks. Rolling back to the previous pair depends on data compatibility.',
    ),
    path: '.github/workflows/ci.yml',
  },
  {
    label: local('Simulations académiques', 'Academy simulations'),
    steps: [
      local('Tag de version admissible', 'Eligible version tag'),
      local('Bundle Web et digest OCI', 'Web bundle and OCI digest'),
      local('Installation dans le registre', 'Registry installation'),
    ],
    note: local(
      'Le registre permet de retrouver un bundle par activité et version. L’atelier charge le bundle choisi dans une iframe d’origine distincte.',
      'The registry resolves a bundle by activity and version. The workshop loads the selected bundle in a separate-origin iframe.',
    ),
    path: '.github/workflows/simulations.yml',
  },
  {
    label: local('Contenu pédagogique', 'Learning content'),
    steps: [
      local('Catalogue, Markdown et médias', 'Catalogue, Markdown and media'),
      local('Validation éditoriale', 'Editorial validation'),
      local('Activation par digest approuvé', 'Activation by approved digest'),
    ],
    note: local(
      'Les identifiants et prérequis viennent du catalogue. Les leçons et leurs états éditoriaux conditionnent ce que l’atelier peut afficher et valider.',
      'The catalogue defines identities and prerequisites. Lessons and editorial states determine what the workshop can display and validate.',
    ),
    path: '.github/workflows/content.yml',
  },
  {
    label: 'Showcase',
    steps: [
      local('Vérification du build public', 'Public build verification'),
      local('Image statique par commit', 'Static image per commit'),
      local(
        'Promotion dédiée et healthcheck',
        'Dedicated promotion and health check',
      ),
    ],
    note: local(
      'L’image est publiée séparément. La promotion sur l’hôte auto-hébergé utilise un digest choisi et restaure le dernier digest sain si le candidat échoue.',
      'The image is published separately. Promotion on the self-hosted server uses a selected digest and restores the last healthy image if the candidate fails.',
    ),
    path: '.github/workflows/showcase.yml',
  },
];

export const decisionLabels = [
  local('Problème', 'Problem'),
  local('Contraintes', 'Constraints'),
  local('Décision', 'Decision'),
  local('Mise en œuvre', 'Implementation'),
  local('Bénéfices', 'Benefits'),
  local('Compromis', 'Trade-offs'),
];

export const decisions = [
  {
    title: local(
      'Valider un acquis sans doublons',
      'Validate learning without duplicate rewards',
    ),
    details: [
      local(
        'Une action peut être renvoyée après une coupure ou un double-clic.',
        'An action can be retried after a network interruption or a double click.',
      ),
      local(
        'Les récompenses dépendent des critères et des prérequis du cursus. Exécuter une simulation constitue une observation.',
        'Rewards depend on the curriculum’s criteria and prerequisites. Running a simulation provides an observation.',
      ),
      local(
        'Confier la validation et l’attribution des récompenses au serveur.',
        'Keep validation and reward grants on the server.',
      ),
      local(
        'L’API contrôle le catalogue et les critères, sérialise la validation et enregistre la récompense dans un registre transactionnel.',
        'The API checks the catalogue and criteria, serialises validation and records the reward in a transactional ledger.',
      ),
      local(
        'Un réessai ne recrédite pas les XP, et les progrès restent cohérents entre sessions.',
        'Retries do not grant XP again, and progress stays consistent between sessions.',
      ),
      local(
        'Les règles et la cohérence des données doivent être vérifiées sur PostgreSQL.',
        'The rules and data consistency must be tested against PostgreSQL.',
      ),
    ],
    path: 'apps/api/src/progression/routes.ts',
  },
  {
    title: local(
      'Associer et rejouer une simulation',
      'Link and replay a simulation',
    ),
    details: [
      local(
        'Un atelier doit pouvoir relancer une version particulière d’une simulation qui évolue.',
        'A workshop must be able to replay a specific version of an evolving simulation.',
      ),
      local(
        'Un projet déclaré prêt doit correspondre au monde et à l’activité du catalogue.',
        'A project marked ready must match the world and activity in the catalogue.',
      ),
      local(
        'Déclarer l’identité dans un manifeste et conserver les versions Web par digest.',
        'Declare identity in a manifest and store Web versions by digest.',
      ),
      local(
        'Le planificateur découvre les manifestes, vérifie les identifiants et choisit les cibles. Le registre associe les bundles versionnés à leur activité.',
        'The planner discovers manifests, validates identifiers and selects targets. The registry links versioned bundles to their activity.',
      ),
      local(
        'Un cours peut retrouver le bundle prévu alors que le projet ou la plateforme a évolué.',
        'A lesson can retrieve its intended bundle even after the project or platform has changed.',
      ),
      local(
        'Il faut maintenir les manifestes et conserver les versions encore référencées.',
        'Manifests must be maintained and referenced versions retained.',
      ),
    ],
    path: 'docs/adr/0006-stockage-simulations.md',
  },
  {
    title: local(
      'Isoler le lecteur et la démo publique',
      'Isolate the player and the public demo',
    ),
    details: [
      local(
        'L’Académie manipule des sessions et des progrès privés. Le portfolio doit être consultable sans compte.',
        'The Academy handles private sessions and progress. The portfolio must work without an account.',
      ),
      local(
        'Limiter les données et le code disponibles dans chaque contexte de navigation.',
        'Limit the data and code available in each browsing context.',
      ),
      local(
        'Dédier une origine au lecteur privé et une application statique à Showcase.',
        'Use a dedicated origin for the private player and a static application for Showcase.',
      ),
      local(
        'L’Académie intègre le lecteur dans une iframe et applique une politique de sécurité. Showcase sert des ressources contrôlées et garde la progression fictive localement.',
        'The Academy embeds the player in an iframe and enforces a security policy. Showcase serves checked assets and stores fictional progress locally.',
      ),
      local(
        'Showcase peut présenter les expériences sans accéder aux sessions ou à la base de l’Académie.',
        'Showcase can demonstrate the experience without accessing Academy sessions or its database.',
      ),
      local(
        'Les échanges entre origines et les ressources publiques demandent des contrats et des contrôles explicites.',
        'Cross-origin communication and public assets require explicit contracts and checks.',
      ),
    ],
    path: 'docs/adr/0008-isolation-web.md',
  },
  {
    title: local(
      'Livrer sur un hôte auto-hébergé',
      'Deliver to a self-hosted server',
    ),
    details: [
      local(
        'Le Web, l’API, les simulations et le contenu évoluent à des rythmes différents.',
        'The web app, API, simulations and content evolve at different rates.',
      ),
      local(
        'Préserver les versions saines et éviter de coupler la publication du portfolio à celle de l’Académie.',
        'Preserve healthy versions and keep portfolio releases independent of Academy releases.',
      ),
      local(
        'Publier des artefacts versionnés que le serveur récupère en sortie.',
        'Publish versioned artifacts that the server pulls.',
      ),
      local(
        'GitHub Actions produit les images et les bundles. Les procédures de promotion appliquent les vérifications de santé et de compatibilité appropriées.',
        'GitHub Actions produces the images and bundles. Promotion procedures apply the relevant health and compatibility checks.',
      ),
      local(
        'Une version Showcase peut être promue et restaurée indépendamment.',
        'A Showcase version can be promoted and rolled back independently.',
      ),
      local(
        'La publication et l’activation sont distinctes. Une migration de données peut limiter le retour arrière de l’Académie.',
        'Publication and activation are separate. A data migration can limit Academy rollback.',
      ),
    ],
    path: 'docs/adr/0007-deploiement-sortant.md',
  },
];
