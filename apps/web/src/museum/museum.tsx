import { settingsNavigation, trophiesNavigation } from '../settings/navigation';
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import type { Catalog } from '@simulation-academy/content-schema';
import type { MuseumPiece } from '@simulation-academy/domain';
import { AppShell, Badge, Button, Card } from '@simulation-academy/ui';
import { SessionPrompt } from '../session/session-prompt';
import orbitPreview from './orbit-preview.png';
import './museum.css';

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
  | { kind: 'detail'; entry: MuseumPiece };
const formatDate = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium' });

export function MuseumThumbnail({ kind }: { kind: MuseumPiece['thumbnail'] }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className="museum-thumbnail">
      {kind === 'orbit-preview' && !failed ? (
        <img
          src={orbitPreview}
          alt="Signal cyan sur une orbite elliptique"
          onError={() => setFailed(true)}
        />
      ) : (
        <span className="museum-thumbnail-fallback">
          <span aria-hidden="true">◇</span> Miniature indisponible
        </span>
      )}
    </div>
  );
}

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
  return (
    <>
      <p>Ta collection privée de simulations et de démonstrations.</p>
      {entries.length === 0 ? (
        <Card>
          <p>Ton musée est encore vide.</p>
        </Card>
      ) : (
        <ul className="museum-gallery" aria-label="Pièces du musée">
          {entries.map((entry) => (
            <li key={entry.id}>
              <Card className="museum-piece">
                <MuseumThumbnail kind={entry.thumbnail} />
                <h2>
                  <a href={`/museum/${entry.id}`}>{entry.title}</a>
                </h2>
                <PieceMeta entry={entry} titles={titles} />
              </Card>
            </li>
          ))}
        </ul>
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
  entry: MuseumPiece;
  titles: ReadonlyMap<string, string>;
}) {
  const [piece, setPiece] = useState(entry);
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
          <MuseumThumbnail kind={piece.thumbnail} />
          <PieceMeta entry={piece} titles={titles} />
          {piece.description && (
            <p className="museum-description">{piece.description}</p>
          )}
          {piece.experimentId && (
            <a href={`/lab/${piece.experimentId}`}>Ouvrir l’expérience</a>
          )}
        </Card>
        <Card className="museum-editor">
          <h2>Modifier la pièce</h2>
          <PieceForm
            initial={piece}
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
    </>
  );
}

type PieceFields = Pick<MuseumPiece, 'title' | 'description'>;
function PieceForm({
  initial,
  save,
  submitLabel,
  valid,
  children,
}: {
  initial?: PieceFields;
  save: (fields: PieceFields) => Promise<void>;
  submitLabel: string;
  valid: boolean;
  children?: React.ReactNode;
}) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{
    error: boolean;
    message: string;
  }>();
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !valid || !title.trim()) return;
    setBusy(true);
    setFeedback(undefined);
    try {
      await save({ title, description });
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
      <Button
        type="submit"
        variant="primary"
        disabled={busy || !valid || !title.trim()}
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
