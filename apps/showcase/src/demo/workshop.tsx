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
    'Observe une **balise fictive** sur une orbite de démonstration. La fréquence $f$ désigne le nombre de tours par seconde.',
    'Observe a **fictional beacon** on a demonstration orbit. Frequency $f$ is the number of cycles per second.',
  ),
  local(
    'Après un intervalle $\\Delta t$, la phase augmente de $f \\times \\Delta t$. L’extrait montre comment nommer et typer ces deux paramètres en C++.',
    'After an interval $\\Delta t$, phase increases by $f \\times \\Delta t$. This snippet shows how to name and type two settings in C++.',
  ),
  local(
    '```cpp\nstruct ReglagesBalise {\n  double rayon;\n  double frequence;\n};\n```',
    '```cpp\nstruct BeaconSettings {\n  double radius;\n  double frequency;\n};\n```',
  ),
].join('\n\n');

export default function Workshop({
  complete,
  onComplete,
}: {
  complete: boolean;
  onComplete: () => void;
}) {
  const [observed, setObserved] = useState(false);
  return (
    <>
      <div className="demo-workshop">
        <article className="demo-panel lesson-showcase">
          <h2>{local('Observer une orbite', 'Observe an orbit')}</h2>
          <Markdown
            skipHtml
            remarkPlugins={[remarkGfm, remarkMath]}
            rehypePlugins={[rehypeKatex]}
          >
            {lesson}
          </Markdown>
        </article>
        <Simulation onObserved={() => setObserved(true)} />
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
