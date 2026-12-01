import { useState } from 'react';
import type { FormEvent } from 'react';
import { Button, Card } from '@simulation-academy/ui';

export function SessionPrompt({ onLogin }: { onLogin: () => void }) {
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
