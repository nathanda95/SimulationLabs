import { local } from '../language';
import { useState } from 'react';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { Medal } from '@simulation-academy/ui';
import 'katex/dist/katex.min.css';
import { Simulation } from './simulation';

const lesson = [
  local(
    'Observe deux **sources synchronisées** sur une grille fictive. Là où leurs crêtes se rencontrent, les signaux peuvent se renforcer.',
    'Observe two **synchronised sources** on a fictional grid. Where their crests meet, the signals can reinforce each other.',
  ),
  local(
    'L’amortissement $d$ est un coefficient compris entre 0 et 1. À chaque pas, la mise à jour applique un facteur $d$ pour atténuer les ondes.',
    'Damping $d$ is a coefficient between 0 and 1. Each update applies a factor of $d$ to attenuate the waves.',
  ),
  local(
    '```cpp\nstruct ReglagesOnde {\n  int sources;\n  float amortissement;\n};\n```',
    '```cpp\nstruct WaveSettings {\n  int sources;\n  float damping;\n};\n```',
  ),
].join('\n\n');

export default function Workshop({
  complete,
  onComplete,
  interference,
}: {
  complete: boolean;
  onComplete: () => void;
  interference: boolean;
}) {
  const [observed, setObserved] = useState(false);
  return (
    <>
      <div className="demo-workshop">
        <article className="demo-panel lesson-showcase">
          <h2>{local('Observer les interférences', 'Observe interference')}</h2>
          <Markdown
            skipHtml
            remarkPlugins={[remarkGfm, remarkMath]}
            rehypePlugins={[rehypeKatex]}
          >
            {lesson}
          </Markdown>
        </article>
        <Simulation
          interference={interference}
          onObserved={() => setObserved(true)}
        />
      </div>
      <section
        className="demo-panel destination"
        aria-label={local('Validation de démonstration', 'Demo validation')}
      >
        <div>
          <h2>Observation</h2>
          <p>
            {complete
              ? local(
                  'Activité validée dans la démo.',
                  'Activity validated in this demo.',
                )
              : local(
                  'Observe au moins un pas avant de valider.',
                  'Observe at least one step before validating.',
                )}
          </p>
        </div>
        {complete ? (
          <div className="demo-actions">
            <Medal tier="bronze" />
            <a className="button" href="#musee">
              {local('Voir le musée', 'View the museum')}
            </a>
          </div>
        ) : (
          <button className="button" disabled={!observed} onClick={onComplete}>
            {local('Valider l’activité fictive', 'Validate the demo activity')}
          </button>
        )}
      </section>
    </>
  );
}
