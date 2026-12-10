import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter/wght.css';
import '@fontsource-variable/space-grotesk/wght.css';
import '@simulation-academy/ui/tokens.css';
import '../showcase.css';
import { LanguageSwitch, local, pageUrl } from '../language';
import {
  academy,
  decisions,
  decisionLabels,
  delivery,
  repository,
  showcase,
  source,
} from './content';
import './case-study.css';

function Flow({ label, steps }: { label: string; steps: string[] }) {
  return (
    <ol className="case-flow" aria-label={label} role="list">
      {steps.map((step, index) => (
        <li key={step}>
          {index > 0 && <span className="flow-arrow" aria-hidden="true" />}
          <span className="flow-node">{step}</span>
        </li>
      ))}
    </ol>
  );
}

function Reference({ path, label }: { path: string; label: string }) {
  return (
    <a className="case-source" href={source(path)}>
      {label} <span aria-hidden="true">↗</span>
    </a>
  );
}

function CaseStudy() {
  const arena = local('Académie privée', 'Private Academy');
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
                'SimulationLabs transforme un apprentissage personnel en campagne scientifique. L’enjeu est de relier des simulations C++ jouables dans le navigateur à un cursus capable de suivre et de valider la progression.',
                'SimulationLabs turns a personal learning project into a scientific campaign. The challenge is to connect C++ simulations that run in the browser with a curriculum that can track and validate progress.',
              )}
            </p>
            <nav
              aria-label={local(
                'Sommaire de l’étude de cas',
                'Case study contents',
              )}
            >
              <a href="#architecture">Architecture</a>
              <a href="#compilation">
                {local('Compilation', 'Build pipeline')}
              </a>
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
              'Un monorepo, deux applications',
              'One monorepo, two applications',
            )}
          </h2>
          <p>
            {local(
              'Les applications partagent des composants et des outils au moment du build. Les sessions, la progression et les données de l’Académie restent dans son environnement privé.',
              'The applications share components and tooling at build time. Academy sessions, progress and data stay in its private environment.',
            )}
          </p>
          <figure className="case-figure boundary">
            <figcaption className="boundary-origin">
              <strong>Monorepo pnpm</strong>
              <span>
                {local(
                  'Interface partagée · Contrats TypeScript · SDK · Outillage',
                  'Shared UI · TypeScript contracts · SDK · Tooling',
                )}
              </span>
            </figcaption>
            <div className="boundary-branches">
              <div className="boundary-lane" data-lane="academy">
                <h3>{arena}</h3>
                <Flow label={arena} steps={academy} />
                <p>
                  {local(
                    'L’atelier sélectionne une version de simulation dans le registre. Le bundle s’exécute dans le navigateur sur une origine dédiée.',
                    'The workshop selects a simulation version from the registry. The bundle runs in the browser on a dedicated origin.',
                  )}
                </p>
              </div>
              <div className="boundary-lane" data-lane="showcase">
                <h3>Showcase</h3>
                <Flow label="Showcase" steps={showcase} />
                <p>
                  {local(
                    'Le navigateur charge une application statique et un WASM de démonstration. La validation fictive ne transmet aucune donnée à l’Académie.',
                    'The browser loads a static application and a demo WASM module. Fictional validation sends no data to the Academy.',
                  )}
                </p>
              </div>
            </div>
          </figure>
          <Reference
            path="docs/adr/0004-monorepo-experiences.md"
            label={local('Décision de monorepo', 'Monorepo decision')}
          />
        </section>

        <section
          id="compilation"
          className="case-band"
          aria-labelledby="compilation-title"
        >
          <div className="frame case-section">
            <h2 id="compilation-title">
              {local(
                'Un projet C++, deux cibles',
                'One C++ project, two targets',
              )}
            </h2>
            <p>
              {local(
                'Le planificateur découvre les manifestes, contrôle les identifiants de projet et de monde, puis sélectionne les cibles concernées. Pour un projet prêt à être publié, ces identifiants doivent correspondre à un nœud du catalogue de production.',
                'The planner discovers manifests, checks project and world identifiers, then selects the affected targets. A project ready to publish must match a node in the production catalogue.',
              )}
            </p>
            <figure className="case-figure boundary">
              <figcaption className="boundary-origin">
                <strong>simulation.json</strong>
                <span>
                  {local(
                    'Identité du projet · Cibles · Sources C++ / CMake',
                    'Project identity · Targets · C++ / CMake source',
                  )}
                </span>
              </figcaption>
              <div className="boundary-branches">
                <div className="boundary-lane" data-lane="academy">
                  <h3>{local('Cible native', 'Native target')}</h3>
                  <Flow
                    label={local('Compilation native', 'Native build')}
                    steps={[
                      'GCC / Clang',
                      local('Binaire Linux', 'Linux binary'),
                      local('Vérifications natives', 'Native checks'),
                    ]}
                  />
                </div>
                <div className="boundary-lane" data-lane="showcase">
                  <h3>{local('Cible navigateur', 'Browser target')}</h3>
                  <Flow
                    label={local(
                      'Compilation WebAssembly',
                      'WebAssembly build',
                    )}
                    steps={[
                      'Emscripten',
                      local(
                        'Bundle HTML, JS et WASM',
                        'HTML, JS and WASM bundle',
                      ),
                      local(
                        'Vérification en navigateur',
                        'Browser verification',
                      ),
                    ]}
                  />
                </div>
              </div>
            </figure>
            <div className="case-links">
              <Reference
                path="tooling/simulation/projects.mjs"
                label={local(
                  'Découverte et association des projets',
                  'Project discovery and matching',
                )}
              />
              <Reference
                path="docs/experiences/BUILD_CONTRACT.md"
                label={local('Contrat de compilation', 'Build contract')}
              />
            </div>
          </div>
        </section>

        <section
          id="livraison"
          className="frame case-section"
          aria-labelledby="livraison-title"
        >
          <h2 id="livraison-title">
            {local('Quatre chaînes de livraison', 'Four delivery pipelines')}
          </h2>
          <p>
            {local(
              'L’Académie publie la plateforme, les simulations et le contenu par trois chaînes distinctes. Showcase possède son propre canal. L’hôte récupère les artefacts versionnés depuis le registre.',
              'The Academy releases its platform, simulations and content through three separate pipelines. Showcase has its own channel. The server pulls versioned artifacts from the registry.',
            )}
          </p>
          <div className="case-pipelines">
            {delivery.map(({ label, steps, note, path }) => (
              <figure className="case-figure pipeline" key={path}>
                <figcaption>{label}</figcaption>
                <Flow label={label} steps={steps} />
                <p>{note}</p>
                <Reference path={path} label={`Workflow · ${label}`} />
              </figure>
            ))}
          </div>
          <Reference
            path="docs/adr/0007-deploiement-sortant.md"
            label={local(
              'Décision d’auto-hébergement',
              'Self-hosting decision',
            )}
          />
        </section>

        <section
          id="decisions"
          className="case-band"
          aria-labelledby="decisions-title"
        >
          <div className="frame case-section">
            <h2 id="decisions-title">
              {local(
                'Les décisions derrière le produit',
                'The decisions behind the product',
              )}
            </h2>
            <div className="case-decisions">
              {decisions.map(({ title, details, path }) => (
                <details key={path}>
                  <summary>{title}</summary>
                  <dl>
                    {details.map((detail, index) => (
                      <div key={decisionLabels[index]}>
                        <dt>{decisionLabels[index]}</dt>
                        <dd>{detail}</dd>
                      </div>
                    ))}
                  </dl>
                  <Reference
                    path={path}
                    label={local(
                      'Voir la source technique',
                      'Read the technical source',
                    )}
                  />
                </details>
              ))}
            </div>
          </div>
        </section>
        <section className="frame case-next" aria-labelledby="suite-title">
          <h2 id="suite-title">{local('Perspectives', 'What’s next')}</h2>
          <p>
            {local(
              'Showcase est en ligne. L’indexation et l’aperçu des liens restent à observer sur les services de recherche et de partage.',
              'Showcase is live. Search indexing and link previews are still to be verified on search and sharing services.',
            )}
          </p>
          <a className="button" href={pageUrl('demo')}>
            {local('Essayer la démo', 'Try the demo')}{' '}
            <span aria-hidden="true">→</span>
          </a>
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
