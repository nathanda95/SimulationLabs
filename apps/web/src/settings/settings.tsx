import { AudioSettings } from './audio-settings';
import { ResetAdvancement } from './reset-advancement';
import { settingsNavigation, trophiesNavigation } from './navigation';
import { useEffect, useState } from 'react';
import { AppShell, Badge, Button, Card } from '@simulation-academy/ui';
import { SessionPrompt } from '../session/session-prompt';

type Connection = {
  available: boolean;
  repository: string;
  login: string | null;
};
const navigation = [
  { href: '/dashboard', label: 'QG', symbol: '⌂' },
  { href: '/campaign', label: 'Campagne', symbol: '◎' },
  { href: '/quests', label: 'Quêtes', symbol: '✧' },
  { href: '/journal', label: 'Carnet', symbol: '▤' },
  { href: '/museum', label: 'Musée', symbol: '◇' },
  trophiesNavigation,
  { ...settingsNavigation, current: true },
];

export function SettingsPage() {
  const [connection, setConnection] = useState<Connection | null>(null);
  const [signedOut, setSignedOut] = useState(false);
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [error, setError] = useState(() =>
    new URLSearchParams(location.search).get('github') === 'failed'
      ? 'Autorisation GitHub refusée ou expirée. Vérifie ton accès au dépôt officiel.'
      : '',
  );
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch('/api/github/connection', {
          signal: controller.signal,
        });
        if (response.status === 401) {
          if (!controller.signal.aborted) setSignedOut(true);
          return;
        }
        if (!response.ok) throw new Error();
        const value: Connection = await response.json();
        if (!controller.signal.aborted) setConnection(value);
      } catch {
        if (!controller.signal.aborted) setError('État GitHub indisponible.');
      }
    }
    void load();
    return () => controller.abort();
  }, [attempt]);

  async function change(method: 'POST' | 'DELETE') {
    setBusy(true);
    setError('');
    try {
      const response = await fetch(
        method === 'POST' ? '/api/github/authorize' : '/api/github/connection',
        { method },
      );
      if (response.status === 401) {
        setConnection(null);
        setSignedOut(true);
        return;
      }
      if (!response.ok) throw new Error();
      if (method === 'POST') {
        const { url }: { url: string } = await response.json();
        location.assign(url);
      } else {
        setConnection((current) => current && { ...current, login: null });
      }
    } catch {
      setError('Opération GitHub indisponible. Réessaie dans un instant.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AppShell brandHref="/" navigation={navigation}>
      <div className="campaign-page">
        <h1>Paramètres</h1>
        {signedOut && (
          <SessionPrompt
            onLogin={() => {
              setSignedOut(false);
              setAttempt((value) => value + 1);
            }}
          />
        )}
        <Card>
          <h2>Connexion GitHub</h2>
          <p>
            Associe ton compte au dépôt officiel en lecture seule. La connexion
            est facultative.
          </p>
          {!connection && !signedOut && !error && (
            <p role="status">Chargement…</p>
          )}
          {connection && (
            <>
              <p>{connection.repository}</p>
              <p role="status">
                <Badge tone={connection.login ? 'success' : 'locked'}>
                  {connection.login
                    ? `Connecté · @${connection.login}`
                    : 'Non connecté'}
                </Badge>
              </p>
              {connection.login ? (
                <Button disabled={busy} onClick={() => void change('DELETE')}>
                  Déconnecter GitHub
                </Button>
              ) : (
                <Button
                  disabled={busy || !connection.available}
                  onClick={() => void change('POST')}
                >
                  Connecter GitHub
                </Button>
              )}
              {!connection.available && (
                <p>GitHub est indisponible sur cette instance.</p>
              )}
            </>
          )}
          {error && <p role="alert">{error}</p>}
          {!connection && !signedOut && error && (
            <Button
              onClick={() => {
                setError('');
                setAttempt((value) => value + 1);
              }}
            >
              Réessayer
            </Button>
          )}
        </Card>
        <AudioSettings />
        <Card>
          <h2>Outils</h2>
          <a href="/ui">Catalogue UI Singularity →</a>
        </Card>
        {connection && <ResetAdvancement />}
      </div>
    </AppShell>
  );
}
