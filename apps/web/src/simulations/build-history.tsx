import { useEffect, useState } from 'react';
import { Badge, Button } from '@simulation-academy/ui';
import type { BuildHistory } from '@simulation-academy/domain';

const labels = {
  running: 'En cours',
  built: 'Compilé',
  failed: 'Échec',
  cancelled: 'Annulé',
};
const date = new Intl.DateTimeFormat('fr-FR', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

export function SimulationBuildHistory({ nodeId }: { nodeId: string }) {
  const [history, setHistory] = useState<BuildHistory>();
  const [status, setStatus] = useState<
    'idle' | 'loading' | 'missing' | 'error'
  >('idle');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    async function read() {
      setStatus('loading');
      const response = await fetch(`/api/lab/${nodeId}/builds`, {
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      if (response.status === 404) {
        setHistory(undefined);
        setStatus('missing');
        return;
      }
      if (!response.ok) throw new Error();
      const value = await response.json();
      if (!controller.signal.aborted) {
        setHistory(value);
        setStatus('idle');
      }
    }
    void read().catch(() => {
      if (!controller.signal.aborted) setStatus('error');
    });
    return () => controller.abort();
  }, [nodeId, attempt]);

  if (status === 'missing') return null;
  return (
    <details className="workshop-block">
      <summary>Historique des builds</summary>
      {status === 'loading' && <p role="status">Chargement des builds…</p>}
      {(status === 'error' || history?.ciAvailable === false) && (
        <p role="alert">Le suivi des builds est momentanément indisponible.</p>
      )}
      <Button
        disabled={status === 'loading'}
        onClick={() => setAttempt((value) => value + 1)}
      >
        Actualiser les builds
      </Button>
      {history && (
        <>
          <p>
            Projet <code>{history.projectId}</code>
          </p>
          <h3>Versions Web installées</h3>
          {history.versions.length === 0 ? (
            <p>Aucun build Web installé.</p>
          ) : (
            <ul>
              {history.versions.map(({ commit, digest, publishedAt }) => (
                <li key={commit}>
                  {history.latest === commit && (
                    <Badge tone="success">Dernier build fonctionnel</Badge>
                  )}
                  <details>
                    <summary>
                      <code>{commit.slice(0, 12)}</code> ·{' '}
                      {date.format(new Date(publishedAt))}
                    </summary>
                    <p>
                      SHA <code>{commit}</code>
                    </p>
                    <p>
                      Digest <code>{digest}</code>
                    </p>
                  </details>
                </li>
              ))}
            </ul>
          )}
          <h3>Tentatives récentes</h3>
          {history.ciAvailable && history.attempts.length === 0 && (
            <p>Aucune tentative récente pour ce projet.</p>
          )}
          <ul>
            {history.attempts.map(
              ({ runId, commit, createdAt, target, state }) => (
                <li key={`${runId}/${target}`}>
                  <Badge tone={state === 'failed' ? 'danger' : 'discovery'}>
                    {labels[state]}
                  </Badge>{' '}
                  {target === 'web' ? 'Web' : 'Natif'} ·{' '}
                  <code>{commit.slice(0, 12)}</code> ·{' '}
                  <time dateTime={createdAt}>
                    {date.format(new Date(createdAt))}
                  </time>
                  {history.proof?.commit === commit && (
                    <p>
                      <a
                        href={history.proof.url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Voir le commit associé à la preuve
                      </a>
                    </p>
                  )}
                </li>
              ),
            )}
          </ul>
        </>
      )}
    </details>
  );
}
