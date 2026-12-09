import { useState } from 'react';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { Medal } from '@simulation-academy/ui';
import 'katex/dist/katex.min.css';
import { Simulation } from './simulation';

const lesson = [
  'Observe une **balise fictive** sur une orbite de démonstration. La fréquence $f$ désigne le nombre de tours par seconde.',
  'Après un intervalle $\\Delta t$, la phase augmente de $f \\times \\Delta t$. L’extrait montre comment nommer et typer ces deux paramètres en C++.',
  '```cpp\nstruct ReglagesBalise {\n  double rayon;\n  double frequence;\n};\n```',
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
          <h2>Observer une orbite</h2>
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
        aria-label="Validation de démonstration"
      >
        <div>
          <h2>Observation</h2>
          <p>
            {complete
              ? 'Activité validée dans la démo.'
              : 'Observe au moins un pas avant de valider.'}
          </p>
        </div>
        {complete ? (
          <div className="demo-actions">
            <Medal tier="bronze" />
            <a className="button" href="#musee">
              Voir le musée
            </a>
          </div>
        ) : (
          <button className="button" disabled={!observed} onClick={onComplete}>
            Valider l’activité fictive
          </button>
        )}
      </section>
    </>
  );
}
