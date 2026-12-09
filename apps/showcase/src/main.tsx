import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter/wght.css';
import '@fontsource-variable/space-grotesk/wght.css';
import '@simulation-academy/ui/tokens.css';
import planet from '../../web/public/visual/planets/world-07-portrait.webp';
import planetMobile from '../../web/public/visual/planets/world-07-mobile.webp';
import system from './assets/system.webp';
import galaxy from './assets/galaxy.webp';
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
        Aller au contenu
      </a>
      <header className="site-header frame">
        <a className="brand" href="#accueil">
          <span className="brand-mark" aria-hidden="true" />
          Simulation<span>Labs</span>
        </a>
        <nav aria-label="Navigation principale">
          <a href="#academie">L’Académie</a>
          <a href="/etude-de-cas/">Étude de cas</a>
          <a className="source-link" href={repository}>
            GitHub <span aria-hidden="true">↗</span>
          </a>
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
                La science
                <br />
                en <em>mouvement.</em>
              </h1>
              <p>
                Un projet d’ingénierie logicielle qui transforme l’apprentissage
                des simulations en campagne d’exploration scientifique.
              </p>
              <a className="button" href="#academie">
                Découvrir le projet <span aria-hidden="true">↓</span>
              </a>
            </div>
            <dl className="facts" aria-label="Cursus cible">
              <div>
                <dt>Mondes</dt>
                <dd>12</dd>
              </div>
              <div>
                <dt>Expériences prévues</dt>
                <dd>69</dd>
              </div>
              <div>
                <dt>Défis de synthèse</dt>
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
                <span /> L’Académie
              </p>
              <h2 id="academie-titre">Un cursus à explorer.</h2>
            </div>
            <p>
              Chaque monde regroupe des expériences autour d’un thème. Les
              prérequis dessinent les routes et les défis de synthèse relient
              les étapes du parcours.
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
                alt="Carte galactique de l’Académie avec ses planètes et leurs trajectoires"
              />
              <figcaption>
                Carte galactique <span>Simulation Academy</span>
              </figcaption>
            </figure>
            <figure>
              <img
                src={system}
                loading="lazy"
                decoding="async"
                width="1100"
                height="680"
                alt="Système planétaire du monde 01 avec les activités réparties en orbite"
              />
              <figcaption>
                Système planétaire <span>Monde 01</span>
              </figcaption>
            </figure>
          </div>
          <div className="pillars">
            <article>
              <h3>L’atelier scientifique</h3>
              <p>
                Lire une mission, ajuster les paramètres d’une simulation et
                consigner ses observations. Les critères du cursus guident
                ensuite la validation et l’attribution des médailles.
              </p>
            </article>
            <article>
              <h3>Le musée des simulations</h3>
              <p>
                Conserver les versions d’une création, comparer leurs paramètres
                et partager une réalisation choisie.
              </p>
            </article>
            <article>
              <h3>Le contenu pédagogique</h3>
              <p>
                Le cursus prévoit 69 expériences. Le catalogue 1.0.0 a mis en
                ligne un premier cours. En décembre 2026, six cours du premier
                monde ont été vérifiés en recette éditoriale.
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
                  <span /> Technologies
                </p>
                <h2 id="tech-titre">Du C++ au navigateur.</h2>
              </div>
              <p>
                Les simulations compilées en WebAssembly s’exécutent dans le
                navigateur. L’Académie utilise une API Fastify et PostgreSQL
                pour conserver séparément la progression et les récompenses.
              </p>
            </div>
            <a className="case-entry" href="/etude-de-cas/">
              Lire l’étude de cas technique <span aria-hidden="true">→</span>
            </a>
            <ul className="stack" aria-label="Pile technique">
              {stack.map((name) => (
                <li key={name}>{name}</li>
              ))}
            </ul>
          </div>
        </section>

        <section id="demo" className="frame demo" aria-labelledby="demo-titre">
          <h2 id="demo-titre">La démonstration interactive</h2>
          <p>
            Explore une carte, lance une simulation et essaie la progression sur
            un parcours dédié.
          </p>
          <a className="button" href="/demo/">
            Lancer la démonstration <span aria-hidden="true">→</span>
          </a>
        </section>
      </main>
      <footer className="frame footer">
        <div>
          <h2>À propos de l’auteur</h2>
          <p>
            nathanda95 conçoit SimulationLabs pour apprendre à développer des
            simulations et documenter leur évolution.
          </p>
        </div>
        <a className="source-link" href={repository}>
          Consulter le dépôt GitHub <span aria-hidden="true">↗</span>
        </a>
      </footer>
    </>
  );
}

createRoot(document.getElementById('root')!).render(<Showcase />);
