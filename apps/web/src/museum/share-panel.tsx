import { useEffect, useState } from 'react';
import { Button, Card } from '@simulation-academy/ui';
import type { MuseumVersion } from '@simulation-academy/domain';

type Share = {
  id: string;
  versionId: string;
  createdAt: string;
  expiresAt: string;
};
type Created = Share & { url: string };
const date = new Intl.DateTimeFormat('fr-FR', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

export function MuseumSharePanel({
  itemId,
  selected,
  versions,
}: {
  itemId: string;
  selected: MuseumVersion;
  versions: MuseumVersion[];
}) {
  const endpoint = `/api/museum/items/${itemId}/shares`;
  const [shares, setShares] = useState<Share[]>();
  const [created, setCreated] = useState<Created>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    async function read() {
      const response = await fetch(endpoint, { signal: controller.signal });
      if (!response.ok) throw new Error();
      const values = await response.json();
      if (!controller.signal.aborted) setShares(values);
    }
    void read().catch(() => {
      if (!controller.signal.aborted)
        setError('Liens de partage indisponibles.');
    });
    return () => controller.abort();
  }, [attempt, endpoint]);

  async function create() {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ versionId: selected.id }),
      });
      const value = await response.json();
      if (!response.ok)
        throw new Error(value.error ?? 'Création du lien impossible.');
      setCreated(value);
      setShares((current) => [value, ...(current ?? [])]);
      setMessage('Lien créé. Copie-le avant de quitter cette page.');
    } catch (failure) {
      setError(
        failure instanceof Error && failure.name !== 'TypeError'
          ? failure.message
          : 'Création du lien impossible.',
      );
    } finally {
      setBusy(false);
    }
  }

  async function revoke(id: string) {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const response = await fetch(`${endpoint}/${id}`, { method: 'DELETE' });
      if (!response.ok) throw new Error();
      setShares((current) => current?.filter((share) => share.id !== id));
      setCreated((current) => (current?.id === id ? undefined : current));
      setMessage('Lien révoqué.');
    } catch {
      setError('Révocation impossible. Actualise les liens puis réessaie.');
    } finally {
      setBusy(false);
    }
  }

  async function copy() {
    if (!created) return;
    try {
      await navigator.clipboard.writeText(created.url);
      setMessage('Lien copié.');
    } catch {
      setMessage('Sélectionne le lien pour le copier manuellement.');
    }
  }

  return (
    <Card className="museum-editor">
      <details>
        <summary>Partager une version</summary>
        <p>
          Un lien permet de voir uniquement la version {selected.sequence}{' '}
          pendant sept jours.
        </p>
        <Button
          type="button"
          disabled={busy || !shares}
          onClick={() => void create()}
        >
          Créer un lien de partage
        </Button>
        {created && (
          <div className="museum-share-link">
            <label>
              Lien à partager
              <input
                readOnly
                value={created.url}
                onFocus={(event) => event.currentTarget.select()}
              />
            </label>
            <Button type="button" onClick={() => void copy()}>
              Copier le lien
            </Button>
          </div>
        )}
        {shares?.length ? (
          <ul aria-label="Liens actifs">
            {shares.map(({ id, versionId, createdAt, expiresAt }) => (
              <li key={id} className="museum-share-entry">
                <span>
                  Version{' '}
                  {
                    versions.find((version) => version.id === versionId)
                      ?.sequence
                  }{' '}
                  · créé le{' '}
                  <time dateTime={createdAt}>
                    {date.format(new Date(createdAt))}
                  </time>{' '}
                  · expire le{' '}
                  <time dateTime={expiresAt}>
                    {date.format(new Date(expiresAt))}
                  </time>
                </span>
                <Button
                  type="button"
                  disabled={busy}
                  onClick={() => void revoke(id)}
                >
                  Révoquer le lien
                </Button>
              </li>
            ))}
          </ul>
        ) : (
          shares && <p>Aucun lien actif pour cette pièce.</p>
        )}
        {error && (
          <>
            <p role="alert">{error}</p>
            <Button
              type="button"
              onClick={() => {
                setError('');
                setAttempt((value) => value + 1);
              }}
            >
              Actualiser les liens
            </Button>
          </>
        )}
        {message && <p role="status">{message}</p>}
      </details>
    </Card>
  );
}
