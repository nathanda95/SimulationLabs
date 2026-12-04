import { useRef, useState } from 'react';
import { Button, Card } from '@simulation-academy/ui';
import './reset-advancement.css';

export function ResetAdvancement() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [step, setStep] = useState(1);
  const [confirmation, setConfirmation] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  async function reset() {
    if (busy || step !== 2 || confirmation !== 'RESET') return;
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/me/reset-advancement', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirmation }),
      });
      if (!response.ok) throw new Error();
      dialog.current?.close();
      setDone(true);
    } catch {
      setError(
        'La réinitialisation a échoué. Vérifie ta session avant de réessayer.',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <h2>Avancement</h2>
      <p>
        Cette action efface tes validations, médailles, quêtes, succès,
        compétences et XP. Le carnet, le musée et les preuves GitHub sont
        conservés.
      </p>
      <button
        type="button"
        className="settings-reset"
        onClick={() => {
          setStep(1);
          setConfirmation('');
          setError('');
          setDone(false);
          dialog.current?.showModal();
        }}
      >
        Réinitialiser mon avancement
      </button>
      {done && (
        <p role="status">
          Avancement réinitialisé. <a href="/campaign">Revenir à la campagne</a>
        </p>
      )}
      <dialog
        ref={dialog}
        className="settings-reset-dialog"
        aria-labelledby="reset-heading"
        onCancel={(event) => {
          if (busy) event.preventDefault();
        }}
      >
        <h3 id="reset-heading">Réinitialiser mon avancement</h3>
        <p>
          Les progrès et récompenses de ton compte seront effacés
          définitivement.
        </p>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (step === 1) setStep(2);
            else void reset();
          }}
        >
          {step === 2 && (
            <p>
              <label>
                Saisis RESET pour confirmer{' '}
                <input
                  autoComplete="off"
                  value={confirmation}
                  onChange={(event) => setConfirmation(event.target.value)}
                />
              </label>
            </p>
          )}
          <div className="settings-reset-actions">
            <Button
              type="button"
              disabled={busy}
              onClick={() => dialog.current?.close()}
            >
              Annuler
            </Button>
            <button
              type="submit"
              className="settings-reset"
              disabled={busy || (step === 2 && confirmation !== 'RESET')}
            >
              {step === 1
                ? 'Continuer'
                : busy
                  ? 'Réinitialisation…'
                  : 'Effacer définitivement'}
            </button>
          </div>
          {error && <p role="alert">{error}</p>}
        </form>
      </dialog>
    </Card>
  );
}
