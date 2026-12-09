import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter/wght.css';
import '@fontsource-variable/space-grotesk/wght.css';
import '@simulation-academy/ui/tokens.css';
import '../showcase.css';
import './case-study.css';

const repository = 'https://github.com/nathanda95/SimulationLabs';
const reference = `${repository}/blob/71d489aa662c804d2f144c4a8860386cc3c3ad75/`;

const views = [
  {
    title: 'Académie privée',
    nodes: ['Interface React', 'API Fastify', 'PostgreSQL'],
    description:
      'L’interface lit le catalogue et envoie les validations à l’API. PostgreSQL conserve les sessions, la progression et les récompenses.',
  },
  {
    title: 'Simulation dans l’Académie',
    nodes: ['Atelier React', 'Lecteur isolé', 'Bundle WebAssembly'],
    description:
      'L’atelier sélectionne une version disponible dans le registre. Le bundle s’exécute dans le navigateur, dans une iframe d’origine distincte.',
  },
  {
    title: 'Showcase',
    nodes: ['Site statique', 'Données fictives', 'Stockage navigateur'],
    description:
      'La vitrine et sa démo ont leurs propres ressources. La progression fictive reste sur le navigateur du visiteur.',
  },
];

const pipelines = [
  {
    title: 'Plateforme',
    nodes: [
      'Contrôles qualité et navigateur',
      'Images Web et API',
      'Promotion de la paire',
    ],
    description:
      'La CI vérifie puis publie les deux images ensemble. Sur l’hôte auto-hébergé, la récupération est sortante et la promotion attend les contrôles de santé. La version précédente peut être restaurée lorsque la compatibilité des données le permet.',
    source: '.github/workflows/ci.yml',
    label: 'Workflow plateforme',
  },
  {
    title: 'Simulations',
    nodes: [
      'Manifeste et sélection',
      'Build C++ natif ou Web',
      'Bundle par version',
    ],
    description:
      'L’outillage découvre les projets auprès de leurs manifestes et choisit les cibles concernées. CMake construit les projets selon la cible et Emscripten produit le bundle Web. Un tag admissible identifie la version à publier. Le registre conserve une référence immuable par digest.',
    source: 'docs/experiences/BUILD_CONTRACT.md',
    label: 'Contrat de compilation',
  },
  {
    title: 'Contenus',
    nodes: [
      'Catalogue et fichiers éditoriaux',
      'Validation du paquet',
      'Activation approuvée',
    ],
    description:
      'Les métadonnées, le Markdown et les illustrations suivent un canal distinct. La promotion du contenu approuvé vérifie sa compatibilité avec la version déployée.',
    source: 'docs/content/CONTENT_CONTRACT.md',
    label: 'Contrat éditorial',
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
      <ol aria-label={`Étapes — ${title}`}>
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
        Aller au contenu
      </a>
      <header className="site-header frame">
        <a className="brand" href="/">
          <span className="brand-mark" aria-hidden="true" />
          Simulation<span>Labs</span>
        </a>
        <nav aria-label="Navigation principale">
          <a href="/">Vitrine</a>
          <a href="/demo/">Démo interactive</a>
          <a href="/etude-de-cas/" aria-current="page">
            Étude de cas
          </a>
        </nav>
      </header>

      <main id="contenu" tabIndex={-1}>
        <section className="case-hero" aria-labelledby="titre">
          <div className="frame">
            <p className="eyebrow">
              <span /> Étude de cas technique
            </p>
            <h1 id="titre">
              Concevoir un laboratoire <em>dans le navigateur.</em>
            </h1>
            <p className="case-intro">
              SimulationLabs est né d’un objectif d’apprentissage personnel :
              concevoir des simulations, observer leurs résultats et documenter
              leur évolution. Simulation Academy organise ce travail en
              missions, expériences et défis de synthèse.
            </p>
            <nav aria-label="Sommaire de l’étude de cas">
              <a href="#architecture">Architecture</a>
              <a href="#livraison">Livraison</a>
              <a href="#decisions">Décisions</a>
            </nav>
          </div>
        </section>

        <section
          id="architecture"
          className="frame case-section"
          aria-labelledby="architecture-title"
        >
          <h2 id="architecture-title">
            Trois parcours, des responsabilités distinctes
          </h2>
          <p>
            Un monorepo pnpm regroupe les applications, les contrats TypeScript,
            les composants d’interface, le SDK et l’outillage de compilation.
            L’Académie utilise React et Vite côté navigateur, Fastify pour les
            règles métier et PostgreSQL avec Drizzle pour la persistance.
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
            Décision de monorepo <span aria-hidden="true">↗</span>
          </a>
        </section>

        <section
          id="livraison"
          className="case-band"
          aria-labelledby="livraison-title"
        >
          <div className="frame case-section">
            <h2 id="livraison-title">Trois chaînes de livraison</h2>
            <p>
              La plateforme, les simulations et les cours évoluent à des rythmes
              différents. Chaque chaîne valide et versionne ses propres
              artefacts.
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
              Décision d’auto-hébergement <span aria-hidden="true">↗</span>
            </a>
          </div>
        </section>

        <section
          id="decisions"
          className="frame case-section"
          aria-labelledby="decisions-title"
        >
          <h2 id="decisions-title">Ce que l’architecture résout</h2>
          <div className="case-decisions">
            <article>
              <h3>Valider un acquis</h3>
              <p>
                Une simulation qui s’exécute fournit un support d’observation.
                Pour valider un acquis, le serveur vérifie les critères et les
                prérequis, puis enregistre les récompenses dans une transaction
                qui évite les doublons en cas de réessai.
              </p>
              <a
                className="case-source"
                href={reference + 'apps/api/src/progression/routes.ts'}
              >
                Règles de progression <span aria-hidden="true">↗</span>
              </a>
            </article>
            <article>
              <h3>Rejouer une version</h3>
              <p>
                Le registre identifie les bundles par digest pour retrouver une
                version précise dans l’atelier. L’origine distincte réserve au
                lecteur la surface nécessaire à l’exécution du bundle.
              </p>
              <a
                className="case-source"
                href={reference + 'docs/adr/0008-isolation-web.md'}
              >
                Décision d’isolation Web <span aria-hidden="true">↗</span>
              </a>
            </article>
            <article>
              <h3>Montrer le produit</h3>
              <p>
                La démo statique réemploie le rendu planétaire et propose une
                simulation technique explicitement autorisée. Son jeu de données
                et son stockage restent propres à Showcase.
              </p>
              <a className="case-source" href="/demo/">
                Essayer la démo <span aria-hidden="true">→</span>
              </a>
            </article>
          </div>
        </section>
        <section className="frame case-next" aria-labelledby="suite-title">
          <h2 id="suite-title">Perspectives</h2>
          <p>
            Les prochains jalons prévoient le canal de publication autonome de
            Showcase, sa version anglaise et les métadonnées de partage et de
            référencement.
          </p>
        </section>
      </main>
      <footer className="frame footer">
        <a className="source-link" href="/">
          ← Retour à la vitrine
        </a>
        <a className="source-link" href={repository}>
          Dépôt SimulationLabs <span aria-hidden="true">↗</span>
        </a>
      </footer>
    </>
  );
}

createRoot(document.getElementById('root')!).render(<CaseStudy />);
