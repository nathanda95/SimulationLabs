import { settingsNavigation } from '../settings/navigation';
import { useEffect, useState } from 'react';
import { AppShell, Badge, Button, Card, Medal } from '@simulation-academy/ui';
import type { TrophyCollection, TrophyEntry } from '@simulation-academy/domain';
import { SessionPrompt } from '../session/session-prompt';
import './trophies.css';

export type TrophyView = 'achievements' | 'medals' | 'skills';
const views = {
  achievements: 'Succès',
  medals: 'Médailles',
  skills: 'Compétences',
};
const navigation = [
  { href: '/dashboard', label: 'QG', symbol: '⌂' },
  { href: '/campaign', label: 'Campagne', symbol: '◎' },
  { href: '/quests', label: 'Quêtes', symbol: '✧' },
  { href: '/journal', label: 'Carnet', symbol: '▤' },
  { href: '/museum', label: 'Musée', symbol: '◇' },
  { href: '/achievements', label: 'Trophées', symbol: '✦', current: true },
  settingsNavigation,
];
const dateFormat = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long' });

function AwardDate({ value }: { value: string }) {
  return <time dateTime={value}>{dateFormat.format(new Date(value))}</time>;
}

function ProofCards({
  entries,
  view,
}: {
  entries: TrophyEntry[];
  view: 'achievements' | 'skills';
}) {
  if (!entries.length) return <p>Aucune entrée dans ce catalogue.</p>;
  return (
    <>
      {!entries.some(({ awardedAt }) => awardedAt) && (
        <p>
          {view === 'skills'
            ? 'Aucune compétence attestée pour le moment.'
            : 'Aucun succès débloqué pour le moment.'}
        </p>
      )}
      <div className="trophy-grid">
        {entries.map(({ id, title, description, awardedAt }) => (
          <Card key={id}>
            <h2>{title}</h2>
            <p>{description}</p>
            <Badge tone={awardedAt ? 'success' : 'locked'}>
              {awardedAt
                ? view === 'skills'
                  ? 'Attestée'
                  : 'Débloqué'
                : view === 'skills'
                  ? 'Preuve requise'
                  : 'Verrouillé'}
            </Badge>
            {awardedAt && (
              <p>
                <AwardDate value={awardedAt} />
              </p>
            )}
          </Card>
        ))}
      </div>
    </>
  );
}

function MedalCollection({ worlds }: { worlds: TrophyCollection['worlds'] }) {
  if (!worlds.some(({ experiments }) => experiments.length))
    return <p>Aucune médaille dans ce catalogue.</p>;
  return worlds
    .filter(({ experiments }) => experiments.length > 0)
    .map((world) => (
      <section key={world.id} aria-labelledby={world.id}>
        <h2 id={world.id}>{world.title}</h2>
        {world.experiments.map((experiment) => (
          <section key={experiment.id} aria-labelledby={experiment.id}>
            <h3 id={experiment.id}>{experiment.title}</h3>
            <div className="trophy-grid">
              {experiment.medals.map(
                ({ tier, awardedAt, requirements, criteria }) => (
                  <Card key={tier}>
                    <Medal tier={tier} />
                    {awardedAt ? (
                      <p>
                        Obtenue le <AwardDate value={awardedAt} />
                      </p>
                    ) : (
                      <>
                        <p>
                          <Badge
                            tone={requirements.length ? 'locked' : 'available'}
                          >
                            {requirements.length ? 'Verrouillée' : 'À obtenir'}
                          </Badge>
                        </p>
                        <ul>
                          {[...requirements, ...criteria].map(
                            (condition, index) => (
                              <li key={index}>{condition}</li>
                            ),
                          )}
                        </ul>
                      </>
                    )}
                  </Card>
                ),
              )}
            </div>
          </section>
        ))}
      </section>
    ));
}

type Load = { data: TrophyCollection } | { signedOut: true } | { error: true };

export function TrophiesPage({ view }: { view: TrophyView }) {
  const [load, setLoad] = useState<Load | null>(null);
  const [attempt, setAttempt] = useState(0);
  function reload() {
    setLoad(null);
    setAttempt((value) => value + 1);
  }
  useEffect(() => {
    const controller = new AbortController();
    async function fetchTrophies() {
      try {
        const response = await fetch('/api/trophies', {
          signal: controller.signal,
        });
        if (response.status === 401) {
          if (!controller.signal.aborted) setLoad({ signedOut: true });
          return;
        }
        if (!response.ok) throw new Error();
        const data: TrophyCollection = await response.json();
        if (!controller.signal.aborted) setLoad({ data });
      } catch {
        if (!controller.signal.aborted) setLoad({ error: true });
      }
    }
    void fetchTrophies();
    return () => controller.abort();
  }, [attempt]);

  return (
    <AppShell brandHref="/" navigation={navigation}>
      <div className="trophies">
        <header>
          <span className="sa-eyebrow">Centre de recherche</span>
          <h1>Salle des trophées</h1>
        </header>
        <nav className="trophy-tabs" aria-label="Collections">
          {Object.entries(views).map(([id, label]) => (
            <a
              key={id}
              href={`/${id}`}
              aria-current={id === view ? 'page' : undefined}
            >
              {label}
            </a>
          ))}
        </nav>
        <h2>{views[view]}</h2>
        {!load && <p role="status">Chargement des trophées…</p>}
        {load && 'signedOut' in load && <SessionPrompt onLogin={reload} />}
        {load && 'error' in load && (
          <Card>
            <p role="alert">Trophées indisponibles.</p>
            <Button onClick={reload}>Réessayer</Button>
          </Card>
        )}
        {load && 'data' in load && (
          <>
            {load.data.fixture && (
              <Badge tone="discovery">Catalogue fictif</Badge>
            )}
            {view === 'medals' ? (
              <MedalCollection worlds={load.data.worlds} />
            ) : (
              <ProofCards entries={load.data[view]} view={view} />
            )}
          </>
        )}
      </div>
    </AppShell>
  );
}
