import { settingsNavigation, trophiesNavigation } from '../settings/navigation';
import { useEffect, useState } from 'react';
import { AppShell, Badge, Button, Card, Medal } from '@simulation-academy/ui';
import type { DashboardSummary } from '@simulation-academy/domain';
import { MuseumThumbnail } from '../museum/museum';
import { SessionPrompt } from '../session/session-prompt';
import './dashboard.css';

const nav = [
  { href: '/dashboard', label: 'QG', symbol: '⌂', current: true },
  { href: '/campaign', label: 'Campagne', symbol: '◎' },
  { href: '/quests', label: 'Quêtes', symbol: '✧' },
  { href: '/journal', label: 'Carnet', symbol: '▤' },
  { href: '/museum', label: 'Musée', symbol: '◇' },
  trophiesNavigation,
  settingsNavigation,
];
type State =
  | { kind: 'loading' | 'anonymous' | 'error' }
  | { kind: 'ready'; summary: DashboardSummary };

export function DashboardPage() {
  const [data, setData] = useState<State>({ kind: 'loading' });
  const [attempt, setAttempt] = useState(0);
  function reload() {
    setData({ kind: 'loading' });
    setAttempt((value) => value + 1);
  }
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      const response = await fetch('/api/dashboard', {
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      if (response.status === 401) setData({ kind: 'anonymous' });
      else if (!response.ok) setData({ kind: 'error' });
      else {
        const summary: DashboardSummary = await response.json();
        if (!controller.signal.aborted) setData({ kind: 'ready', summary });
      }
    }
    void load().catch(() => {
      if (!controller.signal.aborted) setData({ kind: 'error' });
    });
    return () => controller.abort();
  }, [attempt]);

  return (
    <AppShell brandHref="/" navigation={nav}>
      <div className="dashboard-page">
        <header className="dashboard-top">
          <span className="sa-eyebrow">Centre de recherche / QG</span>
          {data.kind === 'ready' && data.summary.catalogMode === 'fixture' && (
            <Badge tone="discovery">Catalogue fictif</Badge>
          )}
        </header>
        <h1>Prêt pour une découverte ?</h1>
        {data.kind === 'loading' && <p role="status">Chargement du QG…</p>}
        {data.kind === 'anonymous' && <SessionPrompt onLogin={reload} />}
        {data.kind === 'error' && (
          <Card>
            <p role="alert">QG indisponible.</p>
            <Button onClick={reload}>Réessayer</Button>
          </Card>
        )}
        {data.kind === 'ready' && <DashboardContent summary={data.summary} />}
      </div>
    </AppShell>
  );
}

function DashboardContent({ summary }: { summary: DashboardSummary }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function start(id: string) {
    setBusy(true);
    setError('');
    try {
      const response = await fetch(`/api/progress/${id}/start`, {
        method: 'POST',
      });
      if (!response.ok) throw new Error('Démarrage refusé.');
      location.assign(`/lab/${id}`);
    } catch {
      setError(
        'Impossible d’ouvrir l’atelier. Tu peux réessayer ou explorer la campagne.',
      );
    } finally {
      setBusy(false);
    }
  }
  const action = summary.resume ?? summary.next;
  const startedAt = summary.resumedMissionStartedAt
    ? new Date(summary.resumedMissionStartedAt)
    : null;
  const stats = [
    {
      label: 'Expériences terminées',
      value: `${summary.experiments.completed} / ${summary.experiments.total}`,
    },
    {
      label: 'Boss terminés',
      value: `${summary.bosses.completed} / ${summary.bosses.total}`,
    },
    { label: 'Médailles', value: summary.medalCount },
    { label: 'Observations', value: summary.noteCount },
    { label: 'XP cumulés', value: `${summary.totalXp} XP` },
  ];
  return (
    <>
      {summary.firstVisit && (
        <p>Ton laboratoire est prêt pour ta première expérience.</p>
      )}
      {!summary.firstVisit && !summary.resume && !summary.next && (
        <p>
          Tu peux revoir tes expériences dans la campagne et retrouver tes
          observations dans le carnet.
        </p>
      )}
      <Card tone="orbital" className="dashboard-hero">
        <div className="dashboard-orbit" aria-hidden="true">
          <div className="sa-world-orb" />
        </div>
        <div className="dashboard-hero-content">
          <div className="sa-eyebrow">
            {summary.resume ? 'Mission en cours' : 'Prochaine action'}
          </div>
          <h2>{action?.title ?? 'Explorer la campagne'}</h2>
          {action && (
            <p>
              {action.worldTitle} · {action.summary}
            </p>
          )}
          {startedAt && (
            <p>
              Mission commencée le{' '}
              <time dateTime={startedAt.toISOString()}>
                {new Intl.DateTimeFormat('fr-FR', {
                  dateStyle: 'medium',
                }).format(startedAt)}
              </time>
              .
            </p>
          )}
          {summary.resume ? (
            <a className="dashboard-cta" href={`/lab/${summary.resume.id}`}>
              Reprendre l’expérience →
            </a>
          ) : summary.next ? (
            <Button
              variant="primary"
              disabled={busy}
              onClick={() => void start(summary.next!.id)}
            >
              {busy
                ? 'Ouverture…'
                : error
                  ? 'Réessayer d’ouvrir l’atelier'
                  : 'Démarrer l’expérience →'}
            </Button>
          ) : (
            <a className="dashboard-cta" href="/campaign">
              Ouvrir la campagne →
            </a>
          )}
          {action && (
            <p>
              <a href="/campaign">Choisir une autre mission →</a>
            </p>
          )}
          {error && <p role="alert">{error}</p>}
        </div>
      </Card>
      <dl className="dashboard-stats">
        {stats.map(({ label, value }) => (
          <Card key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </Card>
        ))}
      </dl>
      <div className="dashboard-columns">
        <Card>
          <h2>Dernière victoire</h2>
          {summary.victory ? (
            <div className="dashboard-victory">
              <Medal tier={summary.victory.tier} />
              <a href={`/lab/${summary.victory.id}`}>{summary.victory.title}</a>
            </div>
          ) : (
            <p>Aucune médaille obtenue pour le moment.</p>
          )}
          {summary.resume && summary.next && (
            <p>
              Ensuite, <a href="/campaign">{summary.next.title}</a> est
              disponible.
            </p>
          )}
          <a href="/journal">Ouvrir le carnet →</a>
          <p>
            <a href="/achievements">Ouvrir la salle des trophées →</a>
          </p>
        </Card>
        <Card>
          <h2>Quête facultative</h2>
          <p>Les quêtes sont facultatives.</p>
          <a href="/quests">Voir les quêtes →</a>
        </Card>
      </div>
      <Card className="dashboard-recent">
        <div className="dashboard-top">
          <h2>Dernières créations</h2>
          <a href="/museum">Ouvrir le musée →</a>
        </div>
        {summary.recentPieces.length === 0 ? (
          <p>Ton musée est encore vide.</p>
        ) : (
          <ul className="dashboard-pieces">
            {summary.recentPieces.map((piece) => (
              <li key={piece.id}>
                <MuseumThumbnail
                  kind={piece.thumbnail}
                  url={piece.thumbnailUrl}
                />
                <a href={`/museum/${piece.id}`}>{piece.title}</a>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
