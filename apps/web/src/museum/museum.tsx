import { captureMuseumPreview } from './capture';
import { settingsNavigation, trophiesNavigation } from '../settings/navigation';
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import type { Catalog } from '@simulation-academy/content-schema';
import { museumMeasurementKey } from '@simulation-academy/domain';
import type {
  MuseumArtifact,
  MuseumDetail,
  MuseumMeasurement,
  MuseumPiece,
} from '@simulation-academy/domain';
import { AppShell, Badge, Button, Card } from '@simulation-academy/ui';
import { SessionPrompt } from '../session/session-prompt';
import { MuseumThumbnail } from './thumbnail';
export { MuseumThumbnail } from './thumbnail';
import { MuseumSharePanel } from './share-panel';
import { MuseumComparison } from './comparison';
import { MeasurementFields } from './measurements';
import type { MeasurementField } from './measurements';
import './museum.css';
import { MuseumBuild, MuseumBuildPicker } from './version';

const nav = [
  { href: '/dashboard', label: 'QG', symbol: '⌂' },
  { href: '/campaign', label: 'Campagne', symbol: '◎' },
  { href: '/quests', label: 'Quêtes', symbol: '✧' },
  { href: '/journal', label: 'Carnet', symbol: '▤' },
  { href: '/museum', label: 'Musée', symbol: '◇', current: true },
  trophiesNavigation,
  settingsNavigation,
];
type Experiment = Pick<Catalog['experiments'][number], 'id' | 'title'>;
type State =
  | { kind: 'loading' | 'error' | 'missing' | 'anonymous' }
  | { kind: 'gallery'; entries: MuseumPiece[] }
  | { kind: 'detail'; entry: MuseumDetail };
const formatDate = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium' });

export function MuseumPage({ itemId }: { itemId?: string }) {
  const [state, setState] = useState<State>({ kind: 'loading' });
  const [experiments, setExperiments] = useState<Experiment[]>([]);
  const [attempt, setAttempt] = useState(0);
  function reload() {
    setState({ kind: 'loading' });
    setAttempt((value) => value + 1);
  }
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    async function load() {
      const response = await fetch(
        itemId ? `/api/museum/items/${itemId}` : '/api/museum',
        { signal },
      );
      if (signal.aborted) return;
      if (response.status === 401) {
        setState({ kind: 'anonymous' });
      } else if (response.status === 404 && itemId) {
        setState({ kind: 'missing' });
      } else if (!response.ok) {
        setState({ kind: 'error' });
      } else {
        const data = await response.json();
        if (!signal.aborted)
          setState(
            itemId
              ? { kind: 'detail', entry: data }
              : { kind: 'gallery', entries: data },
          );
      }
    }
    void load().catch(() => {
      if (!signal.aborted) setState({ kind: 'error' });
    });
    async function loadExperiments() {
      const response = await fetch('/api/campaign', { signal });
      if (!response.ok) return;
      const catalog: Catalog = await response.json();
      if (!signal.aborted) setExperiments(catalog.experiments);
    }
    void loadExperiments().catch(() => undefined);
    return () => controller.abort();
  }, [attempt, itemId]);
  const titles = new Map(experiments.map(({ id, title }) => [id, title]));
  return (
    <AppShell brandHref="/" navigation={nav}>
      <div className="museum-page">
        <div className="sa-eyebrow">Centre de recherche / Musée</div>
        {state.kind !== 'detail' && <h1>Musée des simulations</h1>}
        {state.kind === 'anonymous' && <SessionPrompt onLogin={reload} />}
        {state.kind === 'loading' && <p role="status">Chargement du musée…</p>}
        {state.kind === 'error' && (
          <Card>
            <p role="alert">Musée indisponible.</p>
            <Button onClick={reload}>Réessayer</Button>
          </Card>
        )}
        {state.kind === 'missing' && (
          <Card>
            <p>Pièce introuvable.</p>
            <a href="/museum">Retour à la galerie</a>
          </Card>
        )}
        {state.kind === 'gallery' && (
          <Gallery
            entries={state.entries}
            experiments={experiments}
            titles={titles}
          />
        )}
        {state.kind === 'detail' && (
          <PieceDetail entry={state.entry} titles={titles} />
        )}
      </div>
    </AppShell>
  );
}

function PieceMeta({
  entry,
  titles,
}: {
  entry: MuseumPiece;
  titles: ReadonlyMap<string, string>;
}) {
  return (
    <div className="museum-meta">
      <Badge tone="locked">Privée</Badge>
      {entry.experimentId && (
        <span>{titles.get(entry.experimentId) ?? entry.experimentId}</span>
      )}
      <time dateTime={entry.createdAt}>
        {formatDate.format(new Date(entry.createdAt))}
      </time>
    </div>
  );
}

function Gallery({
  entries,
  experiments,
  titles,
}: {
  entries: MuseumPiece[];
  experiments: readonly Experiment[];
  titles: ReadonlyMap<string, string>;
}) {
  const requested =
    new URLSearchParams(location.search).get('experienceId') ?? '';
  const [experimentId, setExperimentId] = useState(requested);
  const [query, setQuery] = useState('');
  const [tag, setTag] = useState('');
  const normalize = (value: string) =>
    value
      .normalize('NFD')
      .replace(/\p{Mark}/gu, '')
      .toLocaleLowerCase('fr');
  const tags = [
    ...new Set(entries.flatMap((entry) => entry.tags ?? [])),
  ].sort();
  const filtered = entries.filter((entry) => {
    const labels = entry.tags ?? [];
    const text = [entry.title, entry.description, ...labels].join(' ');
    return (
      (!tag || labels.includes(tag)) &&
      normalize(text).includes(normalize(query.trim()))
    );
  });
  return (
    <>
      <p>Ta collection privée de simulations et de démonstrations.</p>
      {entries.length === 0 ? (
        <Card>
          <p>Ton musée est encore vide.</p>
        </Card>
      ) : (
        <>
          <div className="museum-editor museum-filters">
            <label>
              Rechercher une pièce
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.currentTarget.value)}
              />
            </label>
            <label>
              Filtrer par tag
              <select
                value={tag}
                onChange={(event) => setTag(event.currentTarget.value)}
              >
                <option value="">Tous les tags</option>
                {tags.map((label) => (
                  <option key={label}>{label}</option>
                ))}
              </select>
            </label>
          </div>
          {filtered.length === 0 && <p role="status">Aucune pièce trouvée.</p>}
          <ul className="museum-gallery" aria-label="Pièces du musée">
            {filtered.map((entry) => (
              <li key={entry.id}>
                <Card className="museum-piece">
                  <MuseumThumbnail
                    kind={entry.thumbnail}
                    url={entry.thumbnailUrl}
                  />
                  <h2>
                    <a href={`/museum/${entry.id}`}>{entry.title}</a>
                  </h2>
                  <PieceMeta entry={entry} titles={titles} />
                </Card>
              </li>
            ))}
          </ul>
        </>
      )}
      <Card className="museum-editor">
        <h2>Ajouter une pièce</h2>
        <PieceForm
          valid={experiments.some(({ id }) => id === experimentId)}
          save={async (fields) => {
            const response = await fetch('/api/museum/items', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ ...fields, experimentId }),
            });
            if (response.status === 409)
              throw new Error('Cette expérience est verrouillée.');
            if (!response.ok)
              throw new Error('Création de la pièce impossible.');
            const created: MuseumPiece = await response.json();
            location.assign(`/museum/${created.id}`);
          }}
          submitLabel="Créer la pièce privée"
        >
          <label>
            Expérience
            <select
              value={experimentId}
              onChange={(event) => setExperimentId(event.currentTarget.value)}
              required
            >
              <option value="">Choisir une expérience</option>
              {experiments.map(({ id, title }) => (
                <option value={id} key={id}>
                  {title}
                </option>
              ))}
            </select>
          </label>
        </PieceForm>
      </Card>
    </>
  );
}

function PieceDetail({
  entry,
  titles,
}: {
  entry: MuseumDetail;
  titles: ReadonlyMap<string, string>;
}) {
  const [piece, setPiece] = useState(entry);
  const [selected, setSelected] = useState('');
  const version =
    piece.versions?.find(({ id }) => id === selected) ?? piece.versions?.[0];
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function remove() {
    setBusy(true);
    setError('');
    try {
      const response = await fetch(`/api/museum/items/${piece.id}`, {
        method: 'DELETE',
      });
      if (!response.ok) throw new Error('Suppression impossible.');
      location.assign('/museum');
    } catch {
      setError('Suppression impossible.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <a href="/museum">← Retour à la galerie</a>
      <h1>{piece.title}</h1>
      <div className="museum-detail">
        <Card className="museum-piece">
          {version && (
            <label>
              Version de la pièce
              <select
                value={version.id}
                onChange={(event) => setSelected(event.currentTarget.value)}
              >
                {piece.versions.map(({ id, sequence, createdAt }) => (
                  <option key={id} value={id}>
                    Version {sequence} ·{' '}
                    {formatDate.format(new Date(createdAt))}
                  </option>
                ))}
              </select>
            </label>
          )}
          <MuseumThumbnail
            kind={version ? version.thumbnail : piece.thumbnail}
            url={version ? version.thumbnailUrl : piece.thumbnailUrl}
          />
          <PieceMeta
            entry={version ? { ...piece, tags: version.tags } : piece}
            titles={titles}
          />
          {version && version.title !== piece.title && <h2>{version.title}</h2>}
          <p className="museum-description">
            {version?.description ?? piece.description}
          </p>
          {version?.artifact && (
            <MuseumBuild key={version.id} artifact={version.artifact} />
          )}
          {piece.experimentId && (
            <a href={`/lab/${piece.experimentId}`}>Ouvrir l’expérience</a>
          )}
        </Card>
        <Card className="museum-editor">
          <h2>Modifier la pièce</h2>
          <PieceForm
            initial={piece}
            initialMeasurements={piece.versions?.[0]?.measurements}
            initialArtifact={piece.versions?.[0]?.artifact}
            submitLabel="Enregistrer"
            valid
            save={async (fields) => {
              const response = await fetch(`/api/museum/items/${piece.id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(fields),
              });
              if (!response.ok) throw new Error('Enregistrement impossible.');
              setPiece(await response.json());
              setSelected('');
            }}
          />
          {!confirm ? (
            <Button onClick={() => setConfirm(true)}>Supprimer</Button>
          ) : (
            <div className="museum-actions">
              <span>Supprimer cette pièce ?</span>
              <Button onClick={() => void remove()} disabled={busy}>
                Confirmer la suppression
              </Button>
              <Button onClick={() => setConfirm(false)} disabled={busy}>
                Annuler
              </Button>
            </div>
          )}
          {error && <p role="alert">{error}</p>}
        </Card>
      </div>
      {piece.versions?.length > 1 && (
        <MuseumComparison versions={piece.versions} />
      )}
      {version && (
        <MuseumSharePanel
          itemId={piece.id}
          selected={version}
          versions={piece.versions}
        />
      )}
    </>
  );
}

type PieceFields = Pick<MuseumPiece, 'title' | 'description'> & {
  tags?: string[];
  artifact?: MuseumArtifact | null;
  measurements?: MuseumMeasurement[];
  capture?: string;
};
function PieceForm({
  initial,
  initialMeasurements,
  initialArtifact,
  save,
  submitLabel,
  valid,
  children,
}: {
  initial?: PieceFields;
  initialMeasurements?: MuseumMeasurement[];
  initialArtifact?: MuseumArtifact | null;
  save: (fields: PieceFields) => Promise<void>;
  submitLabel: string;
  valid: boolean;
  children?: React.ReactNode;
}) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [tags, setTags] = useState(initial?.tags?.join(', ') ?? '');
  const [rows, setRows] = useState<MeasurementField[]>(() =>
    (initialMeasurements ?? []).map((row, index) => ({
      ...row,
      id: String(index),
      value: String(row.value),
    })),
  );
  const [artifact, setArtifact] = useState<MuseumArtifact | null>();
  const labels = tags
    .split(',')
    .map((tag) => tag.trim())
    .filter(Boolean);
  const validTags =
    labels.length <= 12 && labels.every((tag) => tag.length <= 32);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{
    error: boolean;
    message: string;
  }>();
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !valid || !validTags || !title.trim()) return;
    setBusy(true);
    setFeedback(undefined);
    try {
      if (rows.some(({ value }) => !value.trim()))
        throw new Error('Renseigne la valeur de chaque donnée.');
      const measurements = rows.map(({ kind, name, unit, value }) => ({
        kind,
        name: name.trim(),
        unit: unit.trim(),
        value: Number(value),
      }));
      if (
        measurements.some((row) => !row.name || !Number.isFinite(row.value)) ||
        new Set(measurements.map(museumMeasurementKey)).size !==
          measurements.length
      )
        throw new Error(
          'Renseigne un nom distinct et une valeur valide pour chaque donnée.',
        );
      const selectedArtifact =
        artifact === undefined ? initialArtifact : artifact;
      const capture = selectedArtifact
        ? await captureMuseumPreview(selectedArtifact)
        : undefined;
      await save({
        title,
        description,
        tags: labels,
        artifact: capture ? selectedArtifact : artifact,
        measurements,
        capture,
      });
      setFeedback({ error: false, message: 'Enregistré.' });
    } catch (error) {
      setFeedback({
        error: true,
        message:
          error instanceof Error && error.name !== 'TypeError'
            ? error.message
            : 'Musée indisponible.',
      });
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit}>
      {children}
      <label>
        Titre
        <input
          required
          maxLength={120}
          value={title}
          onChange={(event) => setTitle(event.currentTarget.value)}
        />
      </label>
      <label>
        Description
        <textarea
          rows={4}
          maxLength={2000}
          value={description}
          onChange={(event) => setDescription(event.currentTarget.value)}
        />
      </label>
      <label>
        Tags
        <input
          value={tags}
          maxLength={407}
          onChange={(event) => setTags(event.currentTarget.value)}
        />
        <small>
          Jusqu’à 12 tags de 32 caractères, séparés par des virgules.
        </small>
      </label>
      <MuseumBuildPicker onChange={setArtifact} />
      <MeasurementFields rows={rows} onChange={setRows} />
      <Button
        type="submit"
        variant="primary"
        disabled={busy || !valid || !validTags || !title.trim()}
      >
        {busy ? 'Enregistrement…' : submitLabel}
      </Button>
      {feedback && (
        <span role={feedback.error ? 'alert' : 'status'}>
          {feedback.message}
        </span>
      )}
    </form>
  );
}
