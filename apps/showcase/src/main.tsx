import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter/wght.css';
import '@fontsource-variable/space-grotesk/wght.css';
import '@simulation-academy/ui/tokens.css';
import planet from '../../web/public/visual/planets/world-07-portrait.webp';
import planetMobile from '../../web/public/visual/planets/world-07-mobile.webp';
import system from './assets/system.webp';
import galaxy from './assets/galaxy.webp';
import { LanguageSwitch, local, pageUrl } from './language';
import './showcase.css';

const repository = 'https://github.com/nathanda95/SimulationLabs';
const stack = [
  'React',
  'TypeScript',
  'Fastify',
  'PostgreSQL',
  'C++',
  'WebAssembly',
];

function Showcase() {
  return (
    <>
      <a className="skip" href="#contenu">
        {local('Aller au contenu', 'Skip to content')}
      </a>
      <header className="site-header frame">
        <a className="brand" href="#accueil">
          <span className="brand-mark" aria-hidden="true" />
          Simulation<span>Labs</span>
        </a>
        <nav aria-label={local('Navigation principale', 'Main navigation')}>
          <a href="#academie">{local('L’Académie', 'The Academy')}</a>
          <a href={pageUrl('case')}>{local('Étude de cas', 'Case study')}</a>
          <a className="source-link" href={repository}>
            GitHub <span aria-hidden="true">↗</span>
          </a>
          <LanguageSwitch page="home" />
        </nav>
      </header>
      <main id="contenu" tabIndex={-1}>
        <section className="hero" id="accueil" aria-labelledby="titre">
          <div className="hero-art" aria-hidden="true">
            <div className="orbit" />
            <img
              className="hero-planet"
              src={planet}
              srcSet={`${planetMobile} 384w, ${planet} 720w`}
              sizes="(max-width: 700px) 90vw, 58vw"
              width="720"
              height="720"
              alt=""
              fetchPriority="high"
            />
          </div>
          <div className="hero-inner frame">
            <div className="hero-copy">
              <p className="eyebrow">
                <span /> Simulation Academy
              </p>
              <h1 id="titre">
                {local('La science', 'Science')}
                <br />
                {local('en', 'in')} <em>{local('mouvement.', 'motion.')}</em>
              </h1>
              <p>
                {local(
                  'Un projet d’ingénierie logicielle qui transforme l’apprentissage des simulations en campagne d’exploration scientifique.',
                  'A software engineering project that turns learning to build simulations into a scientific exploration campaign.',
                )}
              </p>
              <a className="button" href="#academie">
                {local('Découvrir le projet', 'Explore the project')}{' '}
                <span aria-hidden="true">↓</span>
              </a>
            </div>
            <dl
              className="facts"
              aria-label={local('Cursus cible', 'Planned curriculum')}
            >
              <div>
                <dt>{local('Mondes', 'Worlds')}</dt>
                <dd>12</dd>
              </div>
              <div>
                <dt>{local('Expériences prévues', 'Planned experiments')}</dt>
                <dd>69</dd>
              </div>
              <div>
                <dt>{local('Défis de synthèse', 'Capstone challenges')}</dt>
                <dd>12</dd>
              </div>
            </dl>
          </div>
        </section>

        <section
          id="academie"
          className="frame section"
          aria-labelledby="academie-titre"
        >
          <div className="section-lead">
            <div>
              <p className="eyebrow">
                <span /> {local('L’Académie', 'The Academy')}
              </p>
              <h2 id="academie-titre">
                {local('Un cursus à explorer.', 'A curriculum to explore.')}
              </h2>
            </div>
            <p>
              {local(
                'Chaque monde regroupe des expériences autour d’un thème. Les prérequis dessinent les routes et les défis de synthèse relient les étapes du parcours.',
                'Each world groups experiments around a theme. Prerequisites define the routes, and capstone challenges connect the stages of the campaign.',
              )}
            </p>
          </div>
          <div className="screens">
            <figure>
              <img
                src={galaxy}
                loading="lazy"
                decoding="async"
                width="1100"
                height="680"
                alt={local(
                  'Carte galactique de l’Académie avec ses planètes et leurs trajectoires',
                  'The Academy’s galaxy map with planets and travel routes',
                )}
              />
              <figcaption>
                {local('Carte galactique', 'Galaxy map')}{' '}
                <span>Simulation Academy</span>
              </figcaption>
            </figure>
            <figure>
              <img
                src={system}
                loading="lazy"
                decoding="async"
                width="1100"
                height="680"
                alt={local(
                  'Système planétaire du monde 01 avec les activités réparties en orbite',
                  'The first planetary system with activities positioned around its orbit',
                )}
              />
              <figcaption>
                {local('Système planétaire', 'Planetary system')}{' '}
                <span>{local('Monde 01', 'World 01')}</span>
              </figcaption>
            </figure>
          </div>
          <div className="pillars">
            <article>
              <h3>{local('L’atelier scientifique', 'The science workshop')}</h3>
              <p>
                {local(
                  'Lire une mission, ajuster les paramètres d’une simulation et consigner ses observations. Les critères du cursus guident ensuite la validation et l’attribution des médailles.',
                  'Read a mission, adjust a simulation’s parameters and record your observations. The curriculum’s criteria guide validation and medal awards.',
                )}
              </p>
            </article>
            <article>
              <h3>
                {local('Le musée des simulations', 'The simulation museum')}
              </h3>
              <p>
                {local(
                  'Conserver les versions d’une création, comparer leurs paramètres et partager une réalisation choisie.',
                  'Keep versions of your work, compare their settings and share a selected creation.',
                )}
              </p>
            </article>
            <article>
              <h3>{local('Le contenu pédagogique', 'The learning content')}</h3>
              <p>
                {local(
                  'Le cursus prévoit 69 expériences. Le catalogue 1.0.0 a mis en ligne un premier cours. En décembre 2026, six cours du premier monde ont été vérifiés en recette éditoriale.',
                  'The curriculum plans 69 experiments. Catalogue version 1.0.0 published the first lesson. Six lessons from the first world passed editorial acceptance testing in December 2026.',
                )}
              </p>
            </article>
          </div>
        </section>

        <section
          id="technologie"
          className="technology"
          aria-labelledby="tech-titre"
        >
          <div className="frame section">
            <div className="section-lead">
              <div>
                <p className="eyebrow">
                  <span /> {local('Technologies', 'Technology')}
                </p>
                <h2 id="tech-titre">
                  {local('Du C++ au navigateur.', 'From C++ to the browser.')}
                </h2>
              </div>
              <p>
                {local(
                  'Les simulations compilées en WebAssembly s’exécutent dans le navigateur. L’Académie utilise une API Fastify et PostgreSQL pour conserver séparément la progression et les récompenses.',
                  'Simulations compiled to WebAssembly run in the browser. The Academy uses a Fastify API and PostgreSQL to store progress and rewards separately.',
                )}
              </p>
            </div>
            <a className="case-entry" href={pageUrl('case')}>
              {local(
                'Lire l’étude de cas technique',
                'Read the engineering case study',
              )}{' '}
              <span aria-hidden="true">→</span>
            </a>
            <ul
              className="stack"
              aria-label={local('Pile technique', 'Technology stack')}
            >
              {stack.map((name) => (
                <li key={name}>{name}</li>
              ))}
            </ul>
          </div>
        </section>

        <section id="demo" className="frame demo" aria-labelledby="demo-titre">
          <h2 id="demo-titre">
            {local('La démonstration interactive', 'The interactive demo')}
          </h2>
          <p>
            {local(
              'Explore une carte, lance une simulation et essaie la progression sur un parcours dédié.',
              'Explore a map, run a simulation and try a self-contained learning path.',
            )}
          </p>
          <a className="button" href={pageUrl('demo')}>
            {local('Lancer la démonstration', 'Launch the demo')}{' '}
            <span aria-hidden="true">→</span>
          </a>
        </section>
      </main>
      <footer className="frame footer">
        <div>
          <h2>{local('À propos de l’auteur', 'About the author')}</h2>
          <p>
            {local(
              'nathanda95 conçoit SimulationLabs pour apprendre à développer des simulations et documenter leur évolution.',
              'nathanda95 designs and develops SimulationLabs to learn how to build simulations and document their evolution.',
            )}
          </p>
        </div>
        <a className="source-link" href={repository}>
          {local('Consulter le dépôt GitHub', 'View the GitHub repository')}{' '}
          <span aria-hidden="true">↗</span>
        </a>
      </footer>
    </>
  );
}

createRoot(document.getElementById('root')!).render(<Showcase />);
