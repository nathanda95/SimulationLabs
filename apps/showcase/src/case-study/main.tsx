import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter/wght.css';
import '@fontsource-variable/space-grotesk/wght.css';
import '@simulation-academy/ui/tokens.css';
import '../showcase.css';
import { LanguageSwitch, local, pageUrl } from '../language';
import './case-study.css';

const repository = 'https://github.com/nathanda95/SimulationLabs';
const reference = `${repository}/blob/71d489aa662c804d2f144c4a8860386cc3c3ad75/`;

const views = [
  {
    title: local('Académie privée', 'Private Academy'),
    nodes: [
      local('Interface React', 'React interface'),
      local('API Fastify', 'Fastify API'),
      'PostgreSQL',
    ],
    description: local(
      'L’interface lit le catalogue et envoie les validations à l’API. PostgreSQL conserve les sessions, la progression et les récompenses.',
      'The interface reads the catalogue and submits validations to the API. PostgreSQL stores sessions, progress and rewards.',
    ),
  },
  {
    title: local('Simulation dans l’Académie', 'Simulation in the Academy'),
    nodes: [
      local('Atelier React', 'React workshop'),
      local('Lecteur isolé', 'Isolated player'),
      local('Bundle WebAssembly', 'WebAssembly bundle'),
    ],
    description: local(
      'L’atelier sélectionne une version disponible dans le registre. Le bundle s’exécute dans le navigateur, dans une iframe d’origine distincte.',
      'The workshop selects a version from the registry. The bundle runs in the browser in a separate-origin iframe.',
    ),
  },
  {
    title: 'Showcase',
    nodes: [
      local('Site statique', 'Static site'),
      local('Données fictives', 'Fictional data'),
      local('Stockage navigateur', 'Browser storage'),
    ],
    description: local(
      'La vitrine et sa démo ont leurs propres ressources. La progression fictive reste sur le navigateur du visiteur.',
      'The showcase and demo have their own resources. Demo progress stays in the visitor’s browser.',
    ),
  },
];

const pipelines = [
  {
    title: local('Plateforme', 'Platform'),
    nodes: [
      local('Contrôles qualité et navigateur', 'Quality and browser checks'),
      local('Images Web et API', 'Web and API images'),
      local('Promotion de la paire', 'Joint promotion'),
    ],
    description: local(
      'La CI vérifie puis publie les deux images ensemble. Sur l’hôte auto-hébergé, la récupération est sortante et la promotion attend les contrôles de santé. La version précédente peut être restaurée lorsque la compatibilité des données le permet.',
      'CI verifies and publishes the two images together. The self-hosted server pulls releases and promotes them after health checks. It can restore the previous version when the data remains compatible.',
    ),
    source: '.github/workflows/ci.yml',
    label: local('Workflow plateforme', 'Platform workflow'),
  },
  {
    title: 'Simulations',
    nodes: [
      local('Manifeste et sélection', 'Manifest and selection'),
      local('Build C++ natif ou Web', 'Native or Web C++ build'),
      local('Bundle par version', 'Versioned bundle'),
    ],
    description: local(
      'L’outillage découvre les projets auprès de leurs manifestes et choisit les cibles concernées. CMake construit les projets selon la cible et Emscripten produit le bundle Web. Un tag admissible identifie la version à publier. Le registre conserve une référence immuable par digest.',
      'The tooling discovers projects from their manifests and selects the affected targets. CMake builds each target and Emscripten produces the Web bundle. An eligible tag identifies the version to publish. The registry stores an immutable reference by digest.',
    ),
    source: 'docs/experiences/BUILD_CONTRACT.md',
    label: local('Contrat de compilation', 'Build contract'),
  },
  {
    title: local('Contenus', 'Learning content'),
    nodes: [
      local(
        'Catalogue et fichiers éditoriaux',
        'Catalogue and editorial files',
      ),
      local('Validation du paquet', 'Package validation'),
      local('Activation approuvée', 'Approved activation'),
    ],
    description: local(
      'Les métadonnées, le Markdown et les illustrations suivent un canal distinct. La promotion du contenu approuvé vérifie sa compatibilité avec la version déployée.',
      'Metadata, Markdown and illustrations use a separate delivery channel. Promoting approved content checks compatibility with the deployed application.',
    ),
    source: 'docs/content/CONTENT_CONTRACT.md',
    label: local('Contrat éditorial', 'Editorial contract'),
  },
];

function Diagram({
  title,
  nodes,
  description,
}: {
  title: string;
  nodes: string[];
  description: string;
}) {
  return (
    <figure className="case-diagram">
      <figcaption>{title}</figcaption>
      <ol aria-label={local(`Étapes — ${title}`, `Steps — ${title}`)}>
        {nodes.map((node) => (
          <li key={node}>{node}</li>
        ))}
      </ol>
      <p>{description}</p>
    </figure>
  );
}

function CaseStudy() {
  return (
    <>
      <a className="skip" href="#contenu">
        {local('Aller au contenu', 'Skip to content')}
      </a>
      <header className="site-header frame">
        <a className="brand" href={pageUrl('home')}>
          <span className="brand-mark" aria-hidden="true" />
          Simulation<span>Labs</span>
        </a>
        <nav aria-label={local('Navigation principale', 'Main navigation')}>
          <a href={pageUrl('home')}>{local('Vitrine', 'Showcase')}</a>
          <a href={pageUrl('demo')}>
            {local('Démo interactive', 'Interactive demo')}
          </a>
          <a href={pageUrl('case')} aria-current="page">
            {local('Étude de cas', 'Case study')}
          </a>
          <LanguageSwitch page="case" />
        </nav>
      </header>

      <main id="contenu" tabIndex={-1}>
        <section className="case-hero" aria-labelledby="titre">
          <div className="frame">
            <p className="eyebrow">
              <span />{' '}
              {local('Étude de cas technique', 'Engineering case study')}
            </p>
            <h1 id="titre">
              {local('Concevoir un laboratoire', 'Building a laboratory')}{' '}
              <em>{local('dans le navigateur.', 'in the browser.')}</em>
            </h1>
            <p className="case-intro">
              {local(
                'SimulationLabs est né d’un objectif d’apprentissage personnel : concevoir des simulations, observer leurs résultats et documenter leur évolution. Simulation Academy organise ce travail en missions, expériences et défis de synthèse.',
                'SimulationLabs began as a personal learning project: design simulations, observe their results and document how they evolve. Simulation Academy structures that work into missions, experiments and capstone challenges.',
              )}
            </p>
            <nav
              aria-label={local(
                'Sommaire de l’étude de cas',
                'Case study contents',
              )}
            >
              <a href="#architecture">Architecture</a>
              <a href="#livraison">{local('Livraison', 'Delivery')}</a>
              <a href="#decisions">{local('Décisions', 'Decisions')}</a>
            </nav>
          </div>
        </section>

        <section
          id="architecture"
          className="frame case-section"
          aria-labelledby="architecture-title"
        >
          <h2 id="architecture-title">
            {local(
              'Trois parcours, des responsabilités distinctes',
              'Three paths with distinct responsibilities',
            )}
          </h2>
          <p>
            {local(
              'Un monorepo pnpm regroupe les applications, les contrats TypeScript, les composants d’interface, le SDK et l’outillage de compilation. L’Académie utilise React et Vite côté navigateur, Fastify pour les règles métier et PostgreSQL avec Drizzle pour la persistance.',
              'A pnpm monorepo brings together the applications, TypeScript contracts, UI components, SDK and build tooling. The Academy uses React and Vite in the browser, Fastify for business rules, and PostgreSQL with Drizzle for persistence.',
            )}
          </p>
          <div className="case-diagrams">
            {views.map((view) => (
              <Diagram key={view.title} {...view} />
            ))}
          </div>
          <a
            className="case-source"
            href={reference + 'docs/adr/0004-monorepo-experiences.md'}
          >
            {local('Décision de monorepo', 'Monorepo decision')}{' '}
            <span aria-hidden="true">↗</span>
          </a>
        </section>

        <section
          id="livraison"
          className="case-band"
          aria-labelledby="livraison-title"
        >
          <div className="frame case-section">
            <h2 id="livraison-title">
              {local('Trois chaînes de livraison', 'Three delivery pipelines')}
            </h2>
            <p>
              {local(
                'La plateforme, les simulations et les cours évoluent à des rythmes différents. Chaque chaîne valide et versionne ses propres artefacts.',
                'The platform, simulations and lessons evolve at different rates. Each pipeline validates and versions its own artifacts.',
              )}
            </p>
            <div className="case-pipelines">
              {pipelines.map(({ source, label, ...pipeline }) => (
                <div key={pipeline.title}>
                  <Diagram {...pipeline} />
                  <a className="case-source" href={reference + source}>
                    {label} <span aria-hidden="true">↗</span>
                  </a>
                </div>
              ))}
            </div>
            <a
              className="case-source"
              href={reference + 'docs/adr/0007-deploiement-sortant.md'}
            >
              {local('Décision d’auto-hébergement', 'Self-hosting decision')}{' '}
              <span aria-hidden="true">↗</span>
            </a>
          </div>
        </section>

        <section
          id="decisions"
          className="frame case-section"
          aria-labelledby="decisions-title"
        >
          <h2 id="decisions-title">
            {local(
              'Ce que l’architecture résout',
              'What the architecture solves',
            )}
          </h2>
          <div className="case-decisions">
            <article>
              <h3>{local('Valider un acquis', 'Validate learning')}</h3>
              <p>
                {local(
                  'Une simulation qui s’exécute fournit un support d’observation. Pour valider un acquis, le serveur vérifie les critères et les prérequis, puis enregistre les récompenses dans une transaction qui évite les doublons en cas de réessai.',
                  'A running simulation gives learners something to observe. To validate learning, the server verifies the criteria and prerequisites, then records rewards in a transaction that prevents duplicates on retries.',
                )}
              </p>
              <a
                className="case-source"
                href={reference + 'apps/api/src/progression/routes.ts'}
              >
                {local('Règles de progression', 'Progression rules')}{' '}
                <span aria-hidden="true">↗</span>
              </a>
            </article>
            <article>
              <h3>{local('Rejouer une version', 'Replay a version')}</h3>
              <p>
                {local(
                  'Le registre identifie les bundles par digest pour retrouver une version précise dans l’atelier. L’origine distincte réserve au lecteur la surface nécessaire à l’exécution du bundle.',
                  'The registry identifies bundles by digest so the workshop can retrieve an exact version. A separate origin isolates the player when it runs the bundle.',
                )}
              </p>
              <a
                className="case-source"
                href={reference + 'docs/adr/0008-isolation-web.md'}
              >
                {local('Décision d’isolation Web', 'Web isolation decision')}{' '}
                <span aria-hidden="true">↗</span>
              </a>
            </article>
            <article>
              <h3>{local('Montrer le produit', 'Show the product')}</h3>
              <p>
                {local(
                  'La démo statique réemploie le rendu planétaire et propose une simulation technique explicitement autorisée. Son jeu de données et son stockage restent propres à Showcase.',
                  'The static demo reuses the planetary rendering and runs a technical simulation explicitly approved for publication. Its data and storage belong to Showcase.',
                )}
              </p>
              <a className="case-source" href={pageUrl('demo')}>
                {local('Essayer la démo', 'Try the demo')}{' '}
                <span aria-hidden="true">→</span>
              </a>
            </article>
          </div>
        </section>
        <section className="frame case-next" aria-labelledby="suite-title">
          <h2 id="suite-title">{local('Perspectives', 'What’s next')}</h2>
          <p>
            {local(
              'Showcase est en ligne. Les prochaines évolutions visent à enrichir la démonstration interactive et à mieux illustrer les choix d’architecture.',
              'Showcase is live. Future work will expand the interactive demo and illustrate the project’s architectural decisions in more detail.',
            )}
          </p>
        </section>
      </main>
      <footer className="frame footer">
        <a className="source-link" href={pageUrl('home')}>
          {local('← Retour à la vitrine', '← Back to Showcase')}
        </a>
        <a className="source-link" href={repository}>
          {local('Dépôt SimulationLabs', 'SimulationLabs repository')}{' '}
          <span aria-hidden="true">↗</span>
        </a>
      </footer>
    </>
  );
}

createRoot(document.getElementById('root')!).render(<CaseStudy />);
