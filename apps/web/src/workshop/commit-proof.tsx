import { useEffect, useState } from 'react';
import { Button } from '@simulation-academy/ui';

type GitHubState = 'confirmed' | 'missing';
type Proof = {
  sha: string;
  url: string;
  projectPath: string | null;
  githubState: GitHubState;
};
const syncLabel = {
  confirmed: 'Commit confirmé par GitHub.',
  missing: 'Commit introuvable sur GitHub. La preuve est conservée.',
};
type ProofState = { proof: Proof | null; linked: boolean; projectPath: string };

export function CommitProof({ nodeId }: { nodeId: string }) {
  const endpoint = `/api/github/proofs/${nodeId}`;
  const [state, setState] = useState<ProofState | null>(null);
  const [commit, setCommit] = useState('');
  const [includePath, setIncludePath] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(endpoint, { signal: controller.signal });
        if (!response.ok) throw new Error();
        const value: ProofState = await response.json();
        if (controller.signal.aborted) return;
        setState(value);
        setCommit(value.proof?.url ?? '');
        setIncludePath(Boolean(value.proof?.projectPath));
      } catch {
        if (!controller.signal.aborted) setError('Preuve indisponible.');
      }
    }
    void load();
    return () => controller.abort();
  }, [endpoint, attempt]);

  async function change(method: 'PUT' | 'DELETE') {
    if (!state || busy) return;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const response = await fetch(
        endpoint,
        method === 'DELETE'
          ? { method }
          : {
              method,
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                commit: commit.trim(),
                projectPath: includePath ? state.projectPath : null,
              }),
            },
      );
      if (!response.ok) {
        const result: { error?: string } = await response.json();
        if (response.status === 403 && method === 'PUT')
          setState({ ...state, linked: false });
        throw new Error(result.error ?? 'Modification refusée.');
      }
      const proof: Proof | null =
        method === 'DELETE' ? null : await response.json();
      setState({ ...state, proof });
      setCommit(proof?.url ?? '');
      setIncludePath(Boolean(proof?.projectPath));
      setMessage(proof ? 'Preuve enregistrée.' : 'Preuve retirée.');
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : 'Modification indisponible.',
      );
    } finally {
      setBusy(false);
    }
  }

  async function sync() {
    if (!state?.proof || busy) return;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const response = await fetch(`${endpoint}/sync`, { method: 'POST' });
      const data = await response.json();
      if (response.status === 403) setState({ ...state, linked: false });
      if (!response.ok) {
        setError(data.error ?? 'Synchronisation indisponible.');
        return;
      }
      const githubState = data.githubState as GitHubState;
      setState({ ...state, proof: { ...state.proof, githubState } });
      setMessage(syncLabel[githubState]);
    } catch {
      setError('Synchronisation indisponible. La preuve est conservée.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="workshop-block">
      <h3>Preuve GitHub facultative</h3>
      {!state && !error && <p role="status">Chargement…</p>}
      {state?.proof && (
        <p>
          <a href={state.proof.url} target="_blank" rel="noopener noreferrer">
            Voir le commit {state.proof.sha.slice(0, 12)}
          </a>
          {state.proof.projectPath && (
            <>
              <br />
              <code>{state.proof.projectPath}</code>
            </>
          )}
        </p>
      )}
      {state?.proof && message !== syncLabel[state.proof.githubState] && (
        <p>{syncLabel[state.proof.githubState]}</p>
      )}
      {state?.proof && state.linked && (
        <Button disabled={busy} onClick={() => void sync()}>
          Synchroniser avec GitHub
        </Button>
      )}
      {state?.linked ? (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void change('PUT');
          }}
        >
          <label>
            SHA complet ou URL du commit officiel
            <input
              value={commit}
              onChange={(event) => setCommit(event.target.value)}
              required
              maxLength={160}
            />
          </label>
          <p>
            <label>
              <input
                type="checkbox"
                checked={includePath}
                onChange={(event) => setIncludePath(event.target.checked)}
              />
              Associer le dossier <code>{state.projectPath}</code>
            </label>
          </p>
          <Button type="submit" disabled={busy || !commit.trim()}>
            {state.proof ? 'Modifier la preuve' : 'Enregistrer la preuve'}
          </Button>
        </form>
      ) : (
        state && (
          <p>
            <a href="/settings">Connecter GitHub dans Paramètres</a> pour
            ajouter ou modifier une preuve.
          </p>
        )
      )}
      {state?.proof && (
        <p>
          <Button disabled={busy} onClick={() => void change('DELETE')}>
            Retirer la preuve
          </Button>
        </p>
      )}
      {message && <p role="status">{message}</p>}
      {error && <p role="alert">{error}</p>}
      {!state && error && (
        <Button
          onClick={() => {
            setError('');
            setAttempt((value) => value + 1);
          }}
        >
          Réessayer
        </Button>
      )}
    </section>
  );
}
