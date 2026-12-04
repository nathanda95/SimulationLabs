import { settingsNavigation, trophiesNavigation } from '../settings/navigation';
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import type { Catalog } from '@simulation-academy/content-schema';
import { filterResearchNotes } from '@simulation-academy/domain';
import type { NoteDraft, ResearchNote } from '@simulation-academy/domain';
import { AppShell, Button, Card } from '@simulation-academy/ui';
import Markdown from 'react-markdown';
import { SessionPrompt } from '../session/session-prompt';
import './journal.css';

const nav = [
  { href: '/dashboard', label: 'QG', symbol: '⌂' },
  { href: '/campaign', label: 'Campagne', symbol: '◎' },
  { href: '/quests', label: 'Quêtes', symbol: '✧' },
  { href: '/journal', label: 'Carnet', symbol: '▤', current: true },
  { href: '/museum', label: 'Musée', symbol: '◇' },
  trophiesNavigation,
  settingsNavigation,
];
const dateFormat = new Intl.DateTimeFormat('fr-FR', {
  dateStyle: 'medium',
  timeStyle: 'short',
});
type Experiment = Pick<Catalog['experiments'][number], 'id' | 'title'>;
type NotesState =
  | { kind: 'loading' | 'anonymous' | 'error' }
  | { kind: 'ready'; notes: ResearchNote[] };

export function JournalPage() {
  const [experiments, setExperiments] = useState<Experiment[]>([]);
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      const result = await fetch('/api/campaign', {
        signal: controller.signal,
      });
      if (!result.ok) return;
      const catalog: Catalog = await result.json();
      if (!controller.signal.aborted) setExperiments(catalog.experiments);
    }
    void load().catch(() => undefined);
    return () => controller.abort();
  }, []);
  return (
    <AppShell brandHref="/" navigation={nav}>
      <div className="journal-page">
        <div className="sa-eyebrow">Centre de recherche / Carnet</div>
        <h1>Carnet de recherche</h1>
        <p>Consigne tes hypothèses, paramètres et observations.</p>
        <JournalPanel experiments={experiments} />
      </div>
    </AppShell>
  );
}

export function JournalPanel({
  experimentId,
  experiments = [],
}: {
  experimentId?: string;
  experiments?: readonly Experiment[];
}) {
  const [load, setLoad] = useState<NotesState>({ kind: 'loading' });
  const [attempt, setAttempt] = useState(0);
  function reload() {
    setLoad({ kind: 'loading' });
    setAttempt((value) => value + 1);
  }
  useEffect(() => {
    const controller = new AbortController();
    const query = experimentId
      ? `?experimentId=${encodeURIComponent(experimentId)}`
      : '';
    async function fetchNotes() {
      const response = await fetch(`/api/notes${query}`, {
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      if (response.status === 401) {
        setLoad({ kind: 'anonymous' });
      } else if (!response.ok) {
        setLoad({ kind: 'error' });
      } else {
        const notes: ResearchNote[] = await response.json();
        if (!controller.signal.aborted) setLoad({ kind: 'ready', notes });
      }
    }
    void fetchNotes().catch(() => {
      if (!controller.signal.aborted) setLoad({ kind: 'error' });
    });
    return () => controller.abort();
  }, [attempt, experimentId]);

  if (load.kind === 'anonymous') return <SessionPrompt onLogin={reload} />;
  if (load.kind === 'error')
    return (
      <Card>
        <p role="alert">Carnet indisponible.</p>
        <Button onClick={reload}>Réessayer</Button>
      </Card>
    );
  if (load.kind !== 'ready') return <p role="status">Chargement du carnet…</p>;
  return (
    <NoteWorkspace
      startingNotes={load.notes}
      experimentId={experimentId}
      experiments={experiments}
    />
  );
}

function NoteWorkspace({
  startingNotes,
  experimentId,
  experiments,
}: {
  startingNotes: ResearchNote[];
  experimentId?: string;
  experiments: readonly Experiment[];
}) {
  const emptyDraft = (): NoteDraft => ({
    title: '',
    bodyMd: '',
    experimentId: experimentId ?? null,
  });
  const [notes, setNotes] = useState(startingNotes);
  const [query, setQuery] = useState('');
  const visibleNotes = filterResearchNotes(notes, query);
  const [active, setActive] = useState<ResearchNote | null>(null);
  const [draft, setDraft] = useState(emptyDraft);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [notice, setNotice] = useState('');
  const baseline = active ?? emptyDraft();
  const dirty =
    draft.title !== baseline.title ||
    draft.bodyMd !== baseline.bodyMd ||
    draft.experimentId !== baseline.experimentId;
  const labels = new Map(experiments.map(({ id, title }) => [id, title]));

  function select(note: ResearchNote | null) {
    setActive(note);
    setDraft(note ?? emptyDraft());
    setError('');
    setNotice('');
    setConfirmDelete(false);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !draft.title.trim() || !dirty) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const patch: Partial<NoteDraft> = {
        title: draft.title,
        bodyMd: draft.bodyMd,
      };
      if (!active || active.experimentId !== draft.experimentId)
        patch.experimentId = draft.experimentId;
      const response = await fetch(
        active ? `/api/notes/${active.id}` : '/api/notes',
        {
          method: active ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(patch),
        },
      );
      if (response.status === 401)
        throw new Error('Ta session a expiré. Le brouillon reste affiché.');
      if (!response.ok)
        throw new Error(
          'Échec de l’enregistrement. Le brouillon reste affiché.',
        );
      const saved: ResearchNote = await response.json();
      setNotes((previous) => [
        saved,
        ...previous.filter(({ id }) => id !== saved.id),
      ]);
      select(saved);
    } catch (failure) {
      setError(
        failure instanceof Error && failure.name !== 'TypeError'
          ? failure.message
          : 'Échec de l’enregistrement. Le brouillon reste affiché.',
      );
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!active || busy) return;
    setBusy(true);
    setError('');
    try {
      const response = await fetch(`/api/notes/${active.id}`, {
        method: 'DELETE',
      });
      if (!response.ok) throw new Error('Échec de la suppression.');
      setNotes((previous) => previous.filter(({ id }) => id !== active.id));
      select(null);
      setNotice('Note supprimée.');
    } catch {
      setError('Échec de la suppression.');
    } finally {
      setBusy(false);
    }
  }

  const status = busy
    ? confirmDelete
      ? 'Suppression…'
      : 'Enregistrement…'
    : dirty
      ? 'Brouillon non enregistré'
      : active
        ? 'Enregistré'
        : notice;

  return (
    <div className="journal-grid">
      <Card className="journal-list">
        <h2>Mes notes</h2>
        <Button onClick={() => select(null)} disabled={busy}>
          Nouvelle note
        </Button>
        <label className="journal-search">
          Rechercher une note
          <input
            type="search"
            value={query}
            maxLength={120}
            onChange={(event) => setQuery(event.currentTarget.value)}
          />
        </label>
        {!experimentId && (
          <div className="journal-actions" aria-label="Export du carnet">
            <a href="/api/notes/export?format=markdown">Exporter en Markdown</a>
            <a href="/api/notes/export?format=json">Exporter en JSON</a>
          </div>
        )}
        {notes.length === 0 ? (
          <p>Ton carnet est encore vide.</p>
        ) : visibleNotes.length === 0 ? (
          <p role="status">Aucune note ne correspond à la recherche.</p>
        ) : (
          <ul aria-label="Notes du carnet">
            {visibleNotes.map((note) => (
              <li key={note.id}>
                <button
                  type="button"
                  aria-pressed={active?.id === note.id}
                  disabled={busy}
                  onClick={() => select(note)}
                >
                  <strong>{note.title}</strong>
                  <small>{dateFormat.format(new Date(note.updatedAt))}</small>
                  {note.experimentId && !experimentId && (
                    <small>
                      {labels.get(note.experimentId) ?? note.experimentId}
                    </small>
                  )}
                </button>
                {!experimentId &&
                  note.experimentId &&
                  labels.has(note.experimentId) && (
                    <a
                      href={`/lab/${encodeURIComponent(note.experimentId)}?tab=carnet`}
                    >
                      Ouvrir l’atelier associé
                    </a>
                  )}
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Card className="journal-editor">
        <h2>{active ? 'Modifier la note' : 'Nouvelle observation'}</h2>
        <form onSubmit={save}>
          <div className="journal-fields">
            <label>
              Titre
              <input
                value={draft.title}
                maxLength={120}
                required
                disabled={busy}
                onChange={(event) =>
                  setDraft({ ...draft, title: event.currentTarget.value })
                }
              />
            </label>
            {!experimentId && (
              <label>
                Expérience associée
                <select
                  value={draft.experimentId ?? ''}
                  disabled={busy}
                  onChange={(event) =>
                    setDraft({
                      ...draft,
                      experimentId: event.currentTarget.value || null,
                    })
                  }
                >
                  <option value="">Aucune</option>
                  {draft.experimentId && !labels.has(draft.experimentId) && (
                    <option value={draft.experimentId}>
                      {draft.experimentId}
                    </option>
                  )}
                  {experiments.map(({ id, title }) => (
                    <option value={id} key={id}>
                      {title}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
          <label>
            Observation en Markdown
            <textarea
              rows={7}
              maxLength={20000}
              value={draft.bodyMd}
              disabled={busy}
              placeholder="Hypothèse, paramètres, résultat observé…"
              onChange={(event) =>
                setDraft({ ...draft, bodyMd: event.currentTarget.value })
              }
            />
          </label>
          <div className="journal-actions">
            <Button
              type="submit"
              variant="primary"
              disabled={busy || !dirty || !draft.title.trim()}
            >
              Enregistrer
            </Button>
            {active && !confirmDelete && (
              <Button onClick={() => setConfirmDelete(true)} disabled={busy}>
                Supprimer
              </Button>
            )}
            {status && <span role="status">{status}</span>}
          </div>
          {confirmDelete && (
            <div className="journal-actions">
              <span>Supprimer cette note ?</span>
              <Button onClick={() => void remove()} disabled={busy}>
                Confirmer la suppression
              </Button>
              <Button onClick={() => setConfirmDelete(false)} disabled={busy}>
                Annuler
              </Button>
            </div>
          )}
          {error && <p role="alert">{error}</p>}
        </form>
        <section className="journal-preview" aria-label="Aperçu Markdown">
          <h3>Aperçu Markdown</h3>
          {draft.bodyMd.trim() ? (
            <Markdown skipHtml disallowedElements={['img']}>
              {draft.bodyMd}
            </Markdown>
          ) : (
            <p>Aucun contenu à afficher.</p>
          )}
        </section>
      </Card>
    </div>
  );
}
