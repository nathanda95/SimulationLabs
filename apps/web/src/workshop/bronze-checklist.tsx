import { useEffect, useRef, useState } from 'react';
import type { BronzeClaim, WorkshopDetails } from '@simulation-academy/domain';
import { Button, Medal, RewardDialog } from '@simulation-academy/ui';

export function BronzeChecklist({
  nodeId,
  objectives,
  state,
  onClaim,
}: {
  nodeId: string;
  objectives: readonly string[];
  state: NonNullable<WorkshopDetails['bronze']>;
  onClaim: (status: BronzeClaim['status']) => void;
}) {
  const [checked, setChecked] = useState<number[]>([]);
  const [earned, setEarned] = useState(state.earned);
  const [total, setTotal] = useState(state.totalXp);
  const [reward, setReward] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const dialogRef = useRef<HTMLDialogElement>(null);
  const resultRef = useRef<HTMLParagraphElement>(null);
  const complete =
    checked.length === objectives.length && objectives.length > 0;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (reward > 0 && dialog && !dialog.open) dialog.showModal();
  }, [reward]);

  async function claim() {
    if (!complete || earned || busy) return;
    setBusy(true);
    setError('');
    try {
      const response = await fetch(
        `/api/experiments/${nodeId}/medals/bronze/claim`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            catalogVersion: state.catalogVersion,
            checkedCriteria: checked,
          }),
        },
      );
      if (response.status === 401)
        throw new Error(
          'Ta session a expiré. Recharge l’atelier pour te reconnecter.',
        );
      if (response.status === 409)
        throw new Error(
          'La validation est indisponible. Recharge l’atelier pour vérifier le catalogue et les prérequis.',
        );
      if (response.status === 422)
        throw new Error('Confirme tous les critères Bronze avant de valider.');
      if (!response.ok)
        throw new Error('La validation a échoué. Réessaie dans un instant.');
      const result: BronzeClaim = await response.json();
      setEarned(true);
      setTotal(result.totalXp);
      setReward(result.xpGained);
      onClaim(result.status);
    } catch (failure) {
      setError(
        failure instanceof Error ? failure.message : 'La validation a échoué.',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="bronze-checklist">
      <fieldset disabled={earned || busy}>
        <legend>
          <Medal tier="bronze" />
        </legend>
        {objectives.map((objective, index) => (
          <label key={index}>
            <input
              type="checkbox"
              checked={earned || checked.includes(index)}
              onChange={(event) => {
                const selected = event.currentTarget.checked;
                setChecked((previous) =>
                  selected
                    ? [...previous, index]
                    : previous.filter((item) => item !== index),
                );
              }}
            />
            {objective}
          </label>
        ))}
      </fieldset>
      {earned ? (
        <p ref={resultRef} tabIndex={-1} role="status">
          Bronze obtenu
        </p>
      ) : (
        <>
          <p>Confirme chaque critère pour valider ta réalisation.</p>
          <Button
            variant="primary"
            disabled={!complete || busy}
            onClick={() => void claim()}
          >
            {busy ? 'Validation…' : 'Valider le Bronze'}
          </Button>
        </>
      )}
      <p className="workshop-xp" aria-label="Total XP">
        {total} XP cumulés
      </p>
      {error && <p role="alert">{error}</p>}
      <RewardDialog
        dialogRef={dialogRef}
        tier="bronze"
        title="Médaille Bronze obtenue"
        xp={reward}
        onClose={() => resultRef.current?.focus()}
      />
    </div>
  );
}
