import {
  Children,
  createElement,
  isValidElement,
  useEffect,
  useRef,
  useState,
} from 'react';
import type { ReactNode } from 'react';
import Markdown from 'react-markdown';
import type { Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import rehypeHighlight from 'rehype-highlight';
import type { EditorialLesson } from '@simulation-academy/content-schema/editorial';
import 'katex/dist/katex.min.css';
import './lesson.css';

const callouts: Record<string, string> = {
  CONCEPT: 'Concept essentiel',
  INFO: 'Information',
  ATTENTION: 'Attention',
  ERREUR: 'Erreur fréquente',
  CPP: 'Rappel C++',
  ASTUCE: 'Astuce',
  EXEMPLE: 'Exemple',
  EXERCICE: 'Exercice intermédiaire',
  DEFI: 'Défi facultatif',
};

function CodeBlock({ children }: { children?: ReactNode }) {
  const block = useRef<HTMLPreElement>(null);
  const [message, setMessage] = useState('');
  async function copy() {
    try {
      await navigator.clipboard.writeText(block.current?.textContent ?? '');
      setMessage('Code copié.');
    } catch {
      setMessage('Copie indisponible.');
    }
  }
  return (
    <div className="lesson-code">
      <button type="button" onClick={() => void copy()}>
        Copier le code
      </button>
      <span role="status">{message}</span>
      <pre ref={block} tabIndex={0} aria-label="Bloc de code">
        {children}
      </pre>
    </div>
  );
}

function Callout({ children }: { children?: ReactNode }) {
  const nodes = Children.toArray(children).filter(
    (child) => typeof child !== 'string' || child.trim(),
  );
  const first = nodes[0];
  const marker =
    isValidElement<{ children: ReactNode }>(first) &&
    typeof first.props.children === 'string'
      ? /^\[!([A-Z]+)\]$/.exec(first.props.children)?.[1]
      : undefined;
  const title = marker ? callouts[marker] : undefined;
  if (!title) return <blockquote>{children}</blockquote>;
  return (
    <aside className="lesson-callout">
      <strong>{title}</strong>
      {nodes.slice(1)}
    </aside>
  );
}

function DemoStatus({
  reference,
}: {
  reference: EditorialLesson['simulations'][number];
}) {
  const [available, setAvailable] = useState<boolean | null>(null);
  useEffect(() => {
    if (reference.preparation || !reference.commit) return;
    const controller = new AbortController();
    async function check() {
      try {
        const response = await fetch(
          `/api/simulations/${reference.projectId}`,
          { signal: controller.signal },
        );
        if (!response.ok) throw new Error();
        const result: {
          versions: { commit: string; entrypoint?: string }[];
        } = await response.json();
        if (!controller.signal.aborted)
          setAvailable(
            result.versions.some(
              (version) =>
                version.commit === reference.commit &&
                Boolean(version.entrypoint),
            ),
          );
      } catch {
        if (!controller.signal.aborted) setAvailable(false);
      }
    }
    void check();
    return () => controller.abort();
  }, [reference]);
  return (
    <li>
      {reference.projectId} ·{' '}
      {reference.preparation === 'planned'
        ? 'Démonstration en cours de préparation'
        : reference.preparation === 'uncompiled'
          ? 'Démonstration non compilée'
          : !reference.commit
            ? 'Aucune version de démonstration épinglée'
            : available === true
              ? 'Démonstration disponible dans le registre'
              : available === false
                ? 'Démonstration indisponible'
                : 'Vérification de la démonstration…'}
    </li>
  );
}

export function Lesson({ lesson }: { lesson: EditorialLesson }) {
  const article = useRef<HTMLDivElement>(null);
  const [headings, setHeadings] = useState<
    { id: string; title: string; nested: boolean }[]
  >([]);
  useEffect(() => {
    const elements = article.current?.querySelectorAll<HTMLHeadingElement>(
      'h3[id], h4[id], h5[id], h6[id]',
    );
    setHeadings(
      Array.from(elements ?? [], (heading) => ({
        id: heading.id,
        title: heading.textContent ?? '',
        nested: heading.tagName !== 'H3',
      })),
    );
  }, [lesson]);
  return (
    <div className="lesson">
      {headings.length > 0 && (
        <nav aria-label="Sommaire du cours" className="lesson-toc">
          <strong>Sommaire</strong>
          <ul>
            {headings.map(({ id, title, nested }) => (
              <li key={id} data-nested={nested}>
                <a href={`#${id}`}>{title}</a>
              </li>
            ))}
          </ul>
        </nav>
      )}
      {lesson.learningObjectives.length > 0 && (
        <section>
          <h3>Objectifs pédagogiques</h3>
          <ul>
            {lesson.learningObjectives.map((objective, index) => (
              <li key={index}>{objective}</li>
            ))}
          </ul>
        </section>
      )}
      <div ref={article}>
        {lesson.documents.map((document) => {
          function heading(level: number): Components['h1'] {
            return ({ node, children }) =>
              createElement(
                `h${Math.min(level + 3, 6)}`,
                { id: `lesson-${document.id}-${node?.position?.start.line}` },
                children,
              );
          }
          return (
            <section
              key={document.id}
              aria-labelledby={`lesson-${document.id}`}
            >
              <h3 id={`lesson-${document.id}`}>{document.title}</h3>
              <Markdown
                skipHtml
                remarkPlugins={[remarkGfm, remarkMath]}
                rehypePlugins={[rehypeKatex, rehypeHighlight]}
                components={{
                  h1: heading(1),
                  h2: heading(2),
                  h3: heading(3),
                  h4: heading(4),
                  h5: heading(5),
                  h6: heading(6),
                  pre: CodeBlock,
                  blockquote: Callout,
                  table: ({ children }) => (
                    <div
                      className="lesson-scroll"
                      role="region"
                      tabIndex={0}
                      aria-label="Tableau du cours"
                    >
                      <table>{children}</table>
                    </div>
                  ),
                  img: ({ src }) => {
                    const index = lesson.illustrations.findIndex(
                      ({ path }) => src === path,
                    );
                    if (index === -1)
                      return <span>Illustration indisponible.</span>;
                    const figure = lesson.illustrations[index]!;
                    return (
                      <span className="lesson-figure">
                        <a
                          href={figure.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Agrandir : ${figure.title}`}
                        >
                          <img
                            src={figure.url}
                            alt={figure.alt}
                            loading="lazy"
                          />
                        </a>
                        <span>
                          Figure {index + 1} · {figure.title}
                        </span>
                      </span>
                    );
                  },
                }}
              >
                {document.markdown}
              </Markdown>
            </section>
          );
        })}
      </div>
      {lesson.simulations.length > 0 && (
        <section>
          <h3>Démonstrations</h3>
          <ul>
            {lesson.simulations.map((reference) => (
              <DemoStatus
                key={`${reference.projectId}:${reference.commit ?? ''}`}
                reference={reference}
              />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
