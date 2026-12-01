import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import type { Catalog } from '@simulation-academy/content-schema';
import { AppShell, Badge, Button, Card, Medal } from '@simulation-academy/ui';
import { CampaignGraph } from './graph';
import { catalogActivities, requirementMet, statusLabels } from './model';
import type {
  Activity,
  DisplayStatus,
  MapNode,
  ProgressResponse,
} from './model';
import './campaign.css';

const nav = [
  { href: '/', label: 'Accueil', symbol: '⌂' },
  { href: '/campaign', label: 'Campagne', symbol: '◎', current: true },
  { href: '/ui', label: 'Catalogue UI', symbol: '◇' },
];
type Data = { catalog: Catalog; progress: ProgressResponse | null };
type LoadState = { data: Data } | { error: string } | null;
const ordinal = (index: number) => String(index + 1).padStart(2, '0');

async function loadCampaign(signal: AbortSignal): Promise<Data> {
  const [catalogResponse, progressResponse] = await Promise.all([
    fetch('/api/campaign', { signal }),
    fetch('/api/progress', { signal }),
  ]);
  if (
    !catalogResponse.ok ||
    (!progressResponse.ok && progressResponse.status !== 401)
  ) {
    throw new Error(
      'Campagne indisponible. Vérifie que le serveur est démarré.',
    );
  }
  const catalog: Catalog = await catalogResponse.json();
  const progress: ProgressResponse | null = progressResponse.ok
    ? await progressResponse.json()
    : null;
  if (
    progress &&
    (catalog.version !== progress.catalogVersion ||
      catalog.mode !== progress.catalogMode)
  ) {
    throw new Error('Le catalogue a changé. Recharge la campagne.');
  }
  return { catalog, progress };
}

function SessionPrompt({ onLogin }: { onLogin: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: form.get('email'),
          password: form.get('password'),
        }),
      });
      if (response.ok) onLogin();
      else if (response.status === 401) setError('Identifiants invalides.');
      else if (response.status === 429)
        setError('Trop de tentatives. Réessaie dans une minute.');
      else setError('Connexion indisponible.');
    } catch {
      setError('Connexion indisponible.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <Card className="campaign-session">
      <h2>Session locale</h2>
      <p>Connecte-toi pour retrouver ta progression et ouvrir un atelier.</p>
      <form onSubmit={login}>
        <label>
          Courriel
          <input type="email" name="email" autoComplete="username" required />
        </label>
        <label>
          Mot de passe
          <input
            type="password"
            name="password"
            autoComplete="current-password"
            required
          />
        </label>
        <Button type="submit" variant="primary" disabled={busy}>
          {busy ? 'Connexion…' : 'Se connecter'}
        </Button>
      </form>
      {error && <p role="alert">{error}</p>}
    </Card>
  );
}

function PrerequisiteList({
  ids,
  labels,
  statuses,
}: {
  ids: readonly string[];
  labels: ReadonlyMap<string, string>;
  statuses: ReadonlyMap<string, DisplayStatus>;
}) {
  if (!ids.length) return <p>Aucun prérequis.</p>;
  return (
    <ul className="campaign-requirements">
      {ids.map((id) => {
        const status = statuses.get(id);
        const fulfilled = requirementMet(status);
        return (
          <li key={id}>
            <span>{labels.get(id) ?? id}</span>
            <Badge tone={fulfilled ? 'success' : 'locked'}>
              {fulfilled ? 'Validé' : status ? 'À valider' : 'Session requise'}
            </Badge>
          </li>
        );
      })}
    </ul>
  );
}

function WorldDetail({
  world,
  activities,
  statuses,
  labels,
  onReload,
}: {
  world: Catalog['worlds'][number];
  activities: Activity[];
  statuses: ReadonlyMap<string, DisplayStatus>;
  labels: ReadonlyMap<string, string>;
  onReload: () => void;
}) {
  const [selectedId, setSelectedId] = useState(
    () =>
      activities.find(({ id }) => statuses.get(id) === 'available')?.id ??
      activities[0]?.id,
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const selected = activities.find(({ id }) => id === selectedId);
  const status = selected
    ? (statuses.get(selected.id) ?? 'unknown')
    : 'unknown';
  const worldStatus = statuses.get(world.id);
  const nodes: MapNode[] = activities.map(
    ({ id, title, kind, prerequisites }, index) => ({
      id,
      title,
      kind,
      prerequisites,
      number: ordinal(index),
      status: statuses.get(id) ?? 'unknown',
    }),
  );

  async function openActivity(id: string) {
    setBusy(true);
    setError('');
    try {
      const response = await fetch(`/api/progress/${id}/start`, {
        method: 'POST',
      });
      if (response.ok) {
        location.assign(`/lab/${id}`);
      } else if (response.status === 401) {
        onReload();
      } else if (response.status === 409) {
        setError(
          'Prérequis incomplets. Recharge la progression pour consulter les états.',
        );
      } else {
        setError('L’atelier est indisponible.');
      }
    } catch {
      setError('L’atelier est indisponible.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <a href="/campaign">← Carte des mondes</a>
      <h1>{world.title}</h1>
      <p className="campaign-description">{world.summary}</p>
      {world.prerequisites.length > 0 && (
        <Card className="campaign-world-requirements">
          <h2>Accès au monde</h2>
          <PrerequisiteList
            ids={world.prerequisites}
            labels={labels}
            statuses={statuses}
          />
        </Card>
      )}
      {nodes.length === 0 ? (
        <Card>
          <p>Aucune activité dans ce monde.</p>
        </Card>
      ) : (
        <div className="campaign-detail">
          <CampaignGraph
            nodes={nodes}
            selectedId={selectedId}
            onSelect={(id) => {
              setSelectedId(id);
              setError('');
            }}
          />
          {selected && (
            <Card
              tone="orbital"
              className="campaign-inspector"
              role="region"
              aria-labelledby="campaign-selection"
            >
              <div className="sa-eyebrow">{selected.kindLabel}</div>
              <h2 id="campaign-selection">{selected.title}</h2>
              <p>{selected.summary}</p>
              <p data-status={status} className="campaign-inspector-state">
                <span aria-hidden="true">●</span> {statusLabels[status]}
              </p>
              <h3>Prérequis</h3>
              <PrerequisiteList
                ids={selected.prerequisites}
                labels={labels}
                statuses={statuses}
              />
              {worldStatus === 'locked' && (
                <p>
                  Termine les prérequis du monde pour accéder à ses activités.
                </p>
              )}
              {'tiers' in selected && (
                <div
                  className="campaign-medals"
                  aria-label="Paliers de l’expérience"
                >
                  <Medal tier="bronze" />
                  {selected.tiers.silver && <Medal tier="silver" />}
                  {selected.tiers.gold && <Medal tier="gold" />}
                </div>
              )}
              <Button
                variant="primary"
                disabled={busy || status === 'locked' || status === 'unknown'}
                onClick={() => void openActivity(selected.id)}
              >
                {busy ? 'Ouverture…' : 'Ouvrir l’atelier'}
              </Button>
              {error && <p role="alert">{error}</p>}
            </Card>
          )}
        </div>
      )}
    </>
  );
}

export function CampaignPage({
  worldId,
  labId,
}: {
  worldId?: string;
  labId?: string;
}) {
  const [attempt, setAttempt] = useState(0);
  const [load, setLoad] = useState<LoadState>(null);
  function reload() {
    setLoad(null);
    setAttempt((value) => value + 1);
  }
  useEffect(() => {
    const controller = new AbortController();
    loadCampaign(controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) setLoad({ data });
      },
      (error: unknown) => {
        if (!controller.signal.aborted)
          setLoad({
            error:
              error instanceof Error ? error.message : 'Campagne indisponible.',
          });
      },
    );
    return () => controller.abort();
  }, [attempt]);

  return (
    <AppShell brandHref="/" navigation={nav}>
      <div className="campaign-page">
        <header className="campaign-top">
          <span className="sa-eyebrow">
            Centre de recherche / {labId ? 'Atelier' : 'Campagne'}
          </span>
          {load && 'data' in load && load.data.catalog.mode === 'fixture' && (
            <Badge tone="discovery">Catalogue fictif</Badge>
          )}
        </header>
        {!load && <p role="status">Chargement de la campagne…</p>}
        {load && 'error' in load && (
          <Card>
            <h1>Campagne indisponible</h1>
            <p role="alert">{load.error}</p>
            <Button onClick={reload}>Réessayer</Button>
          </Card>
        )}
        {load && 'data' in load && (
          <>
            {!load.data.progress && <SessionPrompt onLogin={reload} />}
            <LoadedCampaign
              {...load.data}
              worldId={worldId}
              labId={labId}
              onReload={reload}
            />
          </>
        )}
      </div>
    </AppShell>
  );
}

function LoadedCampaign({
  catalog,
  progress,
  worldId,
  labId,
  onReload,
}: Data & { worldId?: string; labId?: string; onReload: () => void }) {
  const activities = catalogActivities(catalog);
  const worlds = new Map(catalog.worlds.map((world) => [world.id, world]));
  const statuses = new Map<string, DisplayStatus>(
    progress?.nodes.map(({ nodeId, status }) => [nodeId, status]),
  );
  const labels = new Map(
    [...catalog.worlds, ...activities].map(({ id, title }) => [id, title]),
  );
  const bossWorlds = new Map(
    catalog.bosses.map(({ id, worldId }) => [id, worldId]),
  );

  if (labId) {
    const activity = activities.find(({ id }) => id === labId);
    const status = statuses.get(labId) ?? 'unknown';
    return (
      <>
        <a href={activity ? `/campaign/${activity.worldId}` : '/campaign'}>
          ← Retour à la campagne
        </a>
        <h1>{activity?.title ?? 'Activité introuvable'}</h1>
        {activity && (
          <Card tone="orbital">
            <h2>
              {status === 'locked' || status === 'unknown'
                ? statusLabels[status]
                : 'Entrée de l’atelier'}
            </h2>
            <p>
              {status === 'locked'
                ? 'Termine les prérequis pour ouvrir cet atelier.'
                : status === 'unknown'
                  ? 'Connecte-toi pour consulter cet atelier.'
                  : 'Le contenu de cet atelier est en préparation.'}
            </p>
          </Card>
        )}
      </>
    );
  }
  if (worldId) {
    const world = worlds.get(worldId);
    if (!world)
      return (
        <Card>
          <h1>Monde introuvable</h1>
          <a href="/campaign">Retour à la carte</a>
        </Card>
      );
    return (
      <WorldDetail
        key={worldId}
        world={world}
        activities={activities.filter(
          (activity) => activity.worldId === worldId,
        )}
        statuses={statuses}
        labels={labels}
        onReload={onReload}
      />
    );
  }

  const nodes: MapNode[] = catalog.worlds.map(
    ({ id, title, prerequisites }, index) => ({
      id,
      title,
      kind: 'world',
      number: ordinal(index),
      status: statuses.get(id) ?? 'unknown',
      prerequisites: prerequisites.flatMap((bossId) => {
        const world = bossWorlds.get(bossId);
        return world ? [world] : [];
      }),
    }),
  );
  return (
    <>
      <h1>L’univers des simulations</h1>
      <p className="campaign-description">
        {catalog.worlds.length}{' '}
        {catalog.worlds.length === 1 ? 'monde à explorer' : 'mondes à explorer'}{' '}
        · {catalog.experiments.length} expériences · {catalog.bosses.length}{' '}
        boss
      </p>
      <CampaignGraph nodes={nodes} worldLinks />
    </>
  );
}
