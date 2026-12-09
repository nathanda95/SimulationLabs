import { CommitProof } from './commit-proof';
import { lazy, Suspense } from 'react';
import { JournalPanel } from '../journal/journal';
import { MedalChecklist } from './medal-checklist';
import { WorkshopSimulationPanel } from './simulations';
import { useEffect, useId, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import type { BronzeClaim, WorkshopDetails } from '@simulation-academy/domain';
import { Badge, Button, Card } from '@simulation-academy/ui';
import { statusLabels } from '../campaign/model';
import { BossBriefing } from '../campaign/boss-presentation';
import { isNewReward, RewardPresentation } from './reward-presentation';
import './workshop.css';

const Lesson = lazy(async () => ({
  default: (await import('./lesson')).Lesson,
}));

const tabs = [
  { id: 'mission', label: 'Mission' },
  { id: 'cours', label: 'Cours' },
  { id: 'simulation', label: 'Simulation' },
  { id: 'defis', label: 'Défis' },
  { id: 'carnet', label: 'Carnet' },
  { id: 'code', label: 'Mon code' },
] as const;
type Tab = (typeof tabs)[number]['id'];
const blockLabels = {
  text: 'Texte',
  question: 'Question',
  observation: 'Observation',
} as const;

function currentTab() {
  const requested = new URLSearchParams(location.search).get('tab');
  return tabs.find(({ id }) => id === requested)?.id ?? 'mission';
}

type WorkshopState =
  { details: WorkshopDetails } | { error: string; retry: boolean } | null;

export function Workshop({
  nodeId,
  title,
  summary,
  back,
  signedIn,
  onReauthenticate,
}: {
  nodeId: string;
  title: string;
  summary?: string;
  back: string;
  signedIn: boolean;
  onReauthenticate: () => void;
}) {
  const [state, setState] = useState<WorkshopState>(null);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (!signedIn) return;
    const controller = new AbortController();
    async function load() {
      const response = await fetch(`/api/lab/${nodeId}`, {
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      if (response.status === 401) {
        setState({ error: 'Ta session a expiré.', retry: false });
      } else if (response.status === 409) {
        setState({
          error:
            (await response.json().catch(() => ({}))).error ===
            'Cours indisponible.'
              ? 'Cet atelier est fermé à la consultation.'
              : 'Termine les prérequis pour ouvrir cet atelier.',
          retry: false,
        });
      } else if (!response.ok) {
        throw new Error('Atelier indisponible.');
      } else {
        const details: WorkshopDetails = await response.json();
        if (!controller.signal.aborted) setState({ details });
      }
    }
    void load().catch(() => {
      if (!controller.signal.aborted)
        setState({
          error: 'Atelier indisponible. Réessaie dans un instant.',
          retry: true,
        });
    });
    return () => controller.abort();
  }, [nodeId, retry, signedIn]);

  return (
    <>
      <a href={back}>← Retour à la campagne</a>
      <h1>{title}</h1>
      {!signedIn ? (
        <Card>
          <p>Connecte-toi pour consulter cet atelier.</p>
        </Card>
      ) : !state ? (
        <p role="status">Chargement de l’atelier…</p>
      ) : 'error' in state ? (
        <Card>
          <p role="alert">{state.error}</p>
          {state.retry && (
            <Button
              onClick={() => {
                setState(null);
                setRetry(retry + 1);
              }}
            >
              Réessayer
            </Button>
          )}
          {state.error === 'Ta session a expiré.' && (
            <Button onClick={onReauthenticate}>Se reconnecter</Button>
          )}
        </Card>
      ) : (
        <WorkshopContent
          nodeId={nodeId}
          details={state.details}
          summary={summary}
        />
      )}
    </>
  );
}

function WorkshopContent({
  nodeId,
  details,
  summary,
}: {
  nodeId: string;
  details: WorkshopDetails;
  summary?: string;
}) {
  const [status, setStatus] = useState(details.status);
  const [active, setActive] = useState(currentTab);
  const [revealed, setRevealed] = useState(0);
  const prefix = useId();
  const hints = details.lesson
    ? (details.lesson.hints ?? [])
    : (details.content?.hints ?? []);

  useEffect(() => {
    const onPop = () => setActive(currentTab());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  function activate(tab: Tab) {
    if (tab === active) return;
    const url = new URL(location.href);
    url.searchParams.set('tab', tab);
    history.pushState(null, '', url);
    setActive(tab);
  }

  function navigate(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const indexes: Record<string, number> = {
      ArrowRight: (index + 1) % tabs.length,
      ArrowLeft: (index + tabs.length - 1) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    };
    const next = Object.hasOwn(indexes, event.key)
      ? tabs[indexes[event.key]!]
      : undefined;
    if (!next) return;
    event.preventDefault();
    activate(next.id);
    document.getElementById(`${prefix}-tab-${next.id}`)?.focus();
  }

  const completion = details.boss ?? details.quest;

  return (
    <>
      <div className="workshop-status">
        <Badge
          tone={
            status === 'available'
              ? 'available'
              : status === 'completed' || status === 'mastered'
                ? 'success'
                : 'discovery'
          }
        >
          {statusLabels[status]}
        </Badge>
        {details.bronze && (
          <a href={`/museum?experienceId=${encodeURIComponent(nodeId)}`}>
            Ajouter au musée
          </a>
        )}
      </div>
      <div
        className="workshop-tabs"
        role="tablist"
        aria-label="Onglets de l’atelier"
      >
        {tabs.map(({ id, label }, index) => (
          <button
            key={id}
            type="button"
            role="tab"
            id={`${prefix}-tab-${id}`}
            aria-controls={`${prefix}-panel-${id}`}
            aria-selected={active === id}
            tabIndex={active === id ? 0 : -1}
            onClick={() => activate(id)}
            onKeyDown={(event) => navigate(event, index)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="workshop-layout">
        <div className="workshop-panels">
          {tabs.map(({ id, label }) => {
            const blocks = details.content?.tabs[id] ?? [];
            const lesson = details.lesson;
            const documents = lesson?.documents.filter(
              (document) => (document.tab ?? 'cours') === id,
            );
            return (
              <div
                key={id}
                role="tabpanel"
                id={`${prefix}-panel-${id}`}
                aria-labelledby={`${prefix}-tab-${id}`}
                hidden={active !== id}
                tabIndex={0}
              >
                <Card className="workshop-content">
                  <h2>{label}</h2>
                  {id === 'simulation' && active === id && (
                    <WorkshopSimulationPanel
                      key={nodeId}
                      nodeId={nodeId}
                      canvas={details.content?.demo === 'orbit-preview'}
                    />
                  )}
                  {lesson && (id === 'cours' || documents?.length) ? (
                    active === id && (
                      <Suspense
                        fallback={<p role="status">Chargement du cours…</p>}
                      >
                        <Lesson
                          lesson={{
                            ...lesson,
                            documents: documents ?? [],
                            learningObjectives:
                              id === 'cours' ? lesson.learningObjectives : [],
                            simulations:
                              id === 'cours' ? lesson.simulations : [],
                          }}
                        />
                      </Suspense>
                    )
                  ) : id === 'carnet' && details.bronze ? (
                    active === id && <JournalPanel experimentId={nodeId} />
                  ) : blocks.length === 0 &&
                    id === 'mission' &&
                    (details.boss || details.quest) &&
                    summary ? (
                    <p>{summary}</p>
                  ) : blocks.length === 0 ? (
                    <p>Aucun bloc disponible dans cet onglet.</p>
                  ) : (
                    blocks.map((block, index) => (
                      <article
                        key={index}
                        className="workshop-block"
                        data-kind={block.kind}
                      >
                        <div className="sa-eyebrow">
                          {blockLabels[block.kind]}
                        </div>
                        <h3>{block.title}</h3>
                        <p>{block.body}</p>
                      </article>
                    ))
                  )}
                  {id === 'code' &&
                    active === id &&
                    (details.bronze || details.boss) && (
                      <CommitProof nodeId={nodeId} />
                    )}
                </Card>
              </div>
            );
          })}
        </div>
        <aside
          className="workshop-sidebar"
          aria-labelledby={`${prefix}-objectives`}
        >
          <Card>
            <div className="sa-eyebrow">Journal de mission</div>
            <h2 id={`${prefix}-objectives`}>Objectifs</h2>
            {details.bronze ? (
              <WorkshopMedals
                nodeId={nodeId}
                details={details}
                onClaim={setStatus}
              />
            ) : completion ? (
              <ActivityChecklist
                nodeId={nodeId}
                objectives={details.objectives}
                catalogVersion={completion.catalogVersion}
                kind={details.boss ? 'boss' : 'quest'}
                completed={status === 'completed'}
                onComplete={() => setStatus('completed')}
              />
            ) : (
              <ul className="workshop-objectives">
                {details.objectives.map((objective, index) => (
                  <li key={index}>{objective}</li>
                ))}
              </ul>
            )}
            <h3>Indices</h3>
            {hints.length === 0 ? (
              <p>Aucun indice disponible.</p>
            ) : (
              <>
                <ol className="workshop-hints" aria-live="polite">
                  {hints.slice(0, revealed).map((hint, index) => (
                    <li key={index}>
                      {details.lesson ? (
                        <details open>
                          <summary>Indice {index + 1}</summary>
                          <p>{hint}</p>
                        </details>
                      ) : (
                        hint
                      )}
                    </li>
                  ))}
                </ol>
                <Button
                  disabled={revealed >= hints.length}
                  onClick={() => setRevealed(revealed + 1)}
                >
                  {revealed >= hints.length
                    ? 'Tous les indices sont affichés'
                    : 'Révéler l’indice suivant'}
                </Button>
              </>
            )}
          </Card>
        </aside>
      </div>
    </>
  );
}

function WorkshopMedals({
  nodeId,
  details,
  onClaim,
}: {
  nodeId: string;
  details: WorkshopDetails;
  onClaim: (status: 'completed' | 'mastered') => void;
}) {
  const bronze = details.bronze!;
  const medals = details.medals ?? [
    {
      tier: 'bronze' as const,
      criteria: details.objectives,
      earned: bronze.earned,
    },
  ];
  const [earned, setEarned] = useState(() =>
    medals.filter((medal) => medal.earned).map((medal) => medal.tier),
  );
  const [total, setTotal] = useState(bronze.totalXp);
  return (
    <>
      {medals.map(({ tier, criteria }, index) => (
        <MedalChecklist
          key={tier}
          nodeId={nodeId}
          tier={tier}
          objectives={criteria}
          state={{ ...bronze, earned: earned.includes(tier) }}
          locked={medals
            .slice(0, index)
            .some((medal) => !earned.includes(medal.tier))}
          onClaim={(result) => {
            setEarned((previous) => [...previous, tier]);
            setTotal(result.totalXp);
            onClaim(result.status);
          }}
        />
      ))}
      <p className="workshop-xp" aria-label="Total XP">
        {total} XP cumulés
      </p>
    </>
  );
}

function ActivityChecklist({
  nodeId,
  objectives,
  catalogVersion,
  kind,
  completed,
  onComplete,
}: {
  nodeId: string;
  objectives: string[];
  catalogVersion: string;
  kind: 'boss' | 'quest';
  completed: boolean;
  onComplete: () => void;
}) {
  const [checked, setChecked] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<BronzeClaim>();
  const completedText = useRef<HTMLParagraphElement>(null);
  const isBoss = kind === 'boss';
  const collection = isBoss ? 'bosses' : 'quests';

  async function complete(event: React.FormEvent) {
    event.preventDefault();
    if (busy || completed || checked.length !== objectives.length) return;
    setBusy(true);
    setError('');
    try {
      const response = await fetch(`/api/${collection}/${nodeId}/complete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ catalogVersion, checkedCriteria: checked }),
      });
      if (!response.ok)
        throw new Error(
          'Validation indisponible. Vérifie les prérequis ou recharge l’atelier.',
        );
      const result: BronzeClaim = await response.json();
      setResult(result);
      onComplete();
    } catch (failure) {
      setError(
        failure instanceof Error ? failure.message : 'La validation a échoué.',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <form
        className="bronze-checklist"
        onSubmit={(event) => void complete(event)}
      >
        {isBoss && (
          <BossBriefing
            id={nodeId}
            completed={completed}
            checked={checked.length}
            total={objectives.length}
          />
        )}
        <fieldset disabled={busy || completed}>
          <legend>
            <Badge tone={isBoss ? 'warning' : 'discovery'}>
              {isBoss ? 'Boss · Projet de synthèse' : 'Quête facultative'}
            </Badge>
          </legend>
          {objectives.map((objective, index) => (
            <label key={index}>
              <input
                type="checkbox"
                checked={completed || checked.includes(index)}
                onChange={(event) => {
                  const selected = event.currentTarget.checked;
                  setChecked((previous) =>
                    selected
                      ? [...previous, index]
                      : previous.filter((item) => item !== index),
                  );
                }}
              />
              {objective}
            </label>
          ))}
        </fieldset>
        {completed ? (
          <>
            <p ref={completedText} tabIndex={-1} role="status">
              {isBoss ? 'Synthèse validée' : 'Quête terminée'}
              {result && result.xpGained > 0 ? ` · +${result.xpGained} XP` : ''}
            </p>
            <a href={isBoss ? '/campaign' : '/quests'}>
              {isBoss ? 'Retour à la campagne' : 'Retour aux quêtes'}
            </a>
          </>
        ) : (
          <Button
            type="submit"
            variant="primary"
            disabled={busy || checked.length !== objectives.length}
          >
            {busy
              ? 'Validation…'
              : isBoss
                ? 'Valider la synthèse'
                : 'Valider la quête'}
          </Button>
        )}
        {error && <p role="alert">{error}</p>}
      </form>
      <RewardPresentation
        result={result && isNewReward(result) ? result : undefined}
        kind={kind}
        title={isBoss ? 'Boss · Synthèse validée' : 'Quête terminée'}
        onClose={() => completedText.current?.focus()}
      />
    </>
  );
}
