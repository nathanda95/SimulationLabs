import { settingsNavigation, trophiesNavigation } from '../settings/navigation';
import { SessionPrompt } from '../session/session-prompt';
import { Workshop } from '../workshop/workshop';
import { useEffect, useState } from 'react';
import type { Catalog } from '@simulation-academy/content-schema';
import { AppShell, Badge, Button, Card, Medal } from '@simulation-academy/ui';
import { CampaignGraph } from './graph';
import { Galaxy } from './galaxy';
import { BossBriefing } from './boss-presentation';
import { QuestBrief } from './quest-art';
import { playCampaignSound } from '../audio/campaign-audio';
import { isAccessible } from './galaxy-model';
import { OrbitMedals } from './orbit-medals';
import { SystemMap } from './system-map';
import { hasSystemArt } from './system-model';
import { Planet } from './planet';
import { catalogActivities, requirementMet, statusLabels } from './model';
import type {
  Activity,
  CampaignCatalog,
  DisplayStatus,
  MapNode,
  ProgressResponse,
} from './model';
import './campaign.css';

const nav = [
  { href: '/dashboard', label: 'QG', symbol: '⌂' },
  { href: '/campaign', label: 'Campagne', symbol: '◎' },
  { href: '/quests', label: 'Quêtes', symbol: '✧' },
  { href: '/journal', label: 'Carnet', symbol: '▤' },
  { href: '/museum', label: 'Musée', symbol: '◇' },
  trophiesNavigation,
  settingsNavigation,
];
type Data = { catalog: CampaignCatalog; progress: ProgressResponse | null };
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
  const catalog: CampaignCatalog = await catalogResponse.json();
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
  publication,
  onReload,
  signedIn,
  xpCap,
}: {
  world: Catalog['worlds'][number];
  activities: Activity[];
  statuses: ReadonlyMap<string, DisplayStatus>;
  labels: ReadonlyMap<string, string>;
  publication: NonNullable<CampaignCatalog['publication']>;
  onReload: () => void;
  signedIn: boolean;
  xpCap?: number;
}) {
  const [selectedId, setSelectedId] = useState(() => {
    const requested = new URLSearchParams(location.search).get('activity');
    return (
      activities.find(({ id }) => id === requested)?.id ??
      activities.find(({ id }) => statuses.get(id) === 'in_progress')?.id ??
      activities.find(({ id }) => statuses.get(id) === 'available')?.id ??
      activities[0]?.id
    );
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const selected = activities.find(({ id }) => id === selectedId);
  const status = selected
    ? (statuses.get(selected.id) ?? 'unknown')
    : 'unknown';
  const publicationLabel = (id: string) =>
    publication[id] === 'archived'
      ? 'Archivée'
      : publication[id] && publication[id] !== 'published'
        ? 'À venir'
        : undefined;
  const worldStatus = statuses.get(world.id);
  const system = hasSystemArt(world.id);
  const boss = activities.find(({ kind }) => kind === 'boss');
  const available = activities.filter(
    ({ id, kind }) =>
      kind === 'experience' &&
      statuses.get(id) === 'available' &&
      (!publication[id] || publication[id] === 'published'),
  );
  const nodes: MapNode[] = activities.map(
    ({ id, title, kind, prerequisites }, index) => ({
      id,
      title,
      kind,
      prerequisites,
      number: ordinal(index),
      publicationLabel: publicationLabel(id),
      status: statuses.get(id) ?? 'unknown',
    }),
  );

  function selectActivity(id: string) {
    if (id !== selectedId) {
      const target = activities.find((activity) => activity.id === id);
      playCampaignSound(
        target?.kind === 'quest'
          ? 'anomaly'
          : target?.kind === 'boss'
            ? 'boss'
            : 'selection',
      );
    }
    setSelectedId(id);
    setError('');
  }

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
      <a href={`/campaign?destination=${world.id}`}>← Carte des mondes</a>
      <header
        className={
          system
            ? 'campaign-system-heading'
            : 'campaign-world-heading campaign-orbit-heading'
        }
      >
        <div>
          <span className="sa-eyebrow">
            {system ? 'Système planétaire' : 'Vue orbitale'}
          </span>
          <h1>{world.title}</h1>
          <p className="campaign-description">{world.summary}</p>
          <p
            className="campaign-inspector-state"
            data-status={worldStatus ?? 'unknown'}
          >
            <span>{statusLabels[worldStatus ?? 'unknown']}</span>
          </p>
          {nodes.length > 0 && (
            <div className="campaign-orbit-links">
              <a href="#campaign-activities">
                Activités · {available.length} disponibles
              </a>
              {boss && (
                <a
                  href="#campaign-selection"
                  onClick={() => selectActivity(boss.id)}
                >
                  {boss.title}
                </a>
              )}
              {signedIn && <OrbitMedals worldId={world.id} />}
            </div>
          )}
        </div>
        {!system && (
          <Planet worldId={world.id} status={worldStatus ?? 'unknown'} detail />
        )}
      </header>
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
        <div
          className={
            system ? 'campaign-detail system-layout' : 'campaign-detail'
          }
          id="campaign-activities"
        >
          {system ? (
            <SystemMap
              worldId={world.id}
              worldStatus={worldStatus ?? 'unknown'}
              nodes={nodes}
              selectedId={selectedId}
              onSelect={selectActivity}
            />
          ) : (
            <CampaignGraph
              nodes={nodes}
              selectedId={selectedId}
              onSelect={selectActivity}
            />
          )}
          {selected && (
            <Card
              tone="orbital"
              className="campaign-inspector"
              role="region"
              aria-labelledby="campaign-selection"
            >
              <div className="sa-eyebrow">{selected.kindLabel}</div>
              <h2 id="campaign-selection" tabIndex={-1}>
                {selected.title}
              </h2>
              <p>{selected.summary}</p>
              {selected.kind === 'boss' && (
                <BossBriefing
                  id={selected.id}
                  completed={requirementMet(status)}
                />
              )}
              {selected.kind === 'quest' && (
                <QuestBrief
                  id={selected.id}
                  status={status}
                  xp={
                    'xp' in selected && typeof selected.xp === 'number'
                      ? selected.xp
                      : undefined
                  }
                  xpCap={xpCap}
                />
              )}
              <p data-status={status} className="campaign-inspector-state">
                <span aria-hidden="true">●</span>{' '}
                {publicationLabel(selected.id) ?? statusLabels[status]}
              </p>
              <h3>Prérequis</h3>
              <PrerequisiteList
                ids={selected.prerequisites}
                labels={labels}
                statuses={statuses}
              />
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
                disabled={
                  busy ||
                  status === 'locked' ||
                  status === 'unknown' ||
                  Boolean(publicationLabel(selected.id))
                }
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
  quests = false,
}: {
  worldId?: string;
  labId?: string;
  quests?: boolean;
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

  useEffect(() => {
    const refresh = (event: PageTransitionEvent) => {
      if (event.persisted) setAttempt((value) => value + 1);
    };
    window.addEventListener('pageshow', refresh);
    return () => window.removeEventListener('pageshow', refresh);
  }, []);

  return (
    <AppShell
      brandHref="/"
      navigation={nav.map((item) => ({
        ...item,
        current: item.href === (quests ? '/quests' : '/campaign'),
      }))}
    >
      <div className="campaign-page">
        <header className="campaign-top">
          <span className="sa-eyebrow">
            Centre de recherche /{' '}
            {labId ? 'Atelier' : quests ? 'Quêtes' : 'Campagne'}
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
              quests={quests}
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
  quests,
  onReload,
}: Data & {
  worldId?: string;
  labId?: string;
  quests: boolean;
  onReload: () => void;
}) {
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

  if (quests) {
    return (
      <>
        <h1>Quêtes secondaires</h1>
        {catalog.questXpCap !== undefined && (
          <p>Plafond cumulé : {catalog.questXpCap} XP de quête.</p>
        )}
        {catalog.quests.length === 0 && (
          <p>Aucune quête disponible dans ce catalogue.</p>
        )}
        {catalog.quests.map((quest) => {
          const status = statuses.get(quest.id) ?? 'unknown';
          return (
            <Card key={quest.id}>
              <h2>{quest.title}</h2>
              <p>
                {worlds.get(quest.worldId)?.title} · {quest.summary}
              </p>
              <Badge
                tone={
                  status === 'completed'
                    ? 'success'
                    : status === 'locked'
                      ? 'locked'
                      : 'discovery'
                }
              >
                {statusLabels[status]}
              </Badge>
              <QuestBrief
                id={quest.id}
                status={status}
                xp={quest.xp}
                xpCap={catalog.questXpCap}
              />
              <PrerequisiteList
                ids={quest.prerequisites}
                labels={labels}
                statuses={statuses}
              />
              {status !== 'unknown' && status !== 'locked' && (
                <div className="campaign-quest-links">
                  <a href={`/lab/${quest.id}`}>Ouvrir la quête</a>
                  <a
                    href={`/campaign/${quest.worldId}?activity=${quest.id}#campaign-selection`}
                  >
                    Voir dans le système
                  </a>
                </div>
              )}
            </Card>
          );
        })}
      </>
    );
  }

  if (labId) {
    const activity = activities.find(({ id }) => id === labId);
    if (!activity)
      return (
        <Card>
          <h1>Activité introuvable</h1>
          <a href="/campaign">Retour à la campagne</a>
        </Card>
      );
    return (
      <Workshop
        key={labId}
        nodeId={labId}
        title={activity.title}
        summary={activity.summary}
        back={`/campaign/${activity.worldId}?activity=${activity.id}#campaign-selection`}
        signedIn={Boolean(progress)}
        onReauthenticate={onReload}
      />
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
    const worldStatus = statuses.get(worldId) ?? 'unknown';
    if (!isAccessible(worldStatus)) {
      return (
        <Card>
          <h1>{world.title}</h1>
          <Badge tone="locked">{statusLabels[worldStatus]}</Badge>
          <p>
            {worldStatus === 'locked'
              ? 'Termine les prérequis pour accéder à ce monde.'
              : 'Connecte-toi pour vérifier les accès.'}
          </p>
          {worldStatus === 'locked' && world.prerequisites.length > 0 && (
            <PrerequisiteList
              ids={world.prerequisites}
              labels={labels}
              statuses={statuses}
            />
          )}
          <a href={`/campaign?destination=${world.id}`}>← Carte des mondes</a>
        </Card>
      );
    }
    return (
      <WorldDetail
        key={worldId}
        world={world}
        activities={activities.filter(
          (activity) => activity.worldId === worldId,
        )}
        statuses={statuses}
        labels={labels}
        publication={catalog.publication ?? {}}
        signedIn={Boolean(progress)}
        xpCap={catalog.questXpCap}
        onReload={onReload}
      />
    );
  }

  const nodes = catalog.worlds.map(
    ({ id, title, summary, prerequisites }, index) => ({
      id,
      title,
      summary,
      kind: 'world' as const,
      number: ordinal(index),
      status: statuses.get(id) ?? 'unknown',
      prerequisites: [
        ...new Set(
          prerequisites.flatMap((bossId) => {
            const world = bossWorlds.get(bossId);
            return world && world !== id ? [world] : [];
          }),
        ),
      ],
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
      <Galaxy
        nodes={nodes}
        signedIn={Boolean(progress)}
        scope={`${catalog.mode}:${catalog.version}`}
      />
    </>
  );
}
