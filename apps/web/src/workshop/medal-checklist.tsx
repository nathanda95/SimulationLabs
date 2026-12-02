import { useEffect, useRef, useState } from 'react';
import type { BronzeClaim, WorkshopDetails } from '@simulation-academy/domain';
import { Button, Medal, RewardDialog } from '@simulation-academy/ui';

const labels = { bronze: 'Bronze', silver: 'Argent', gold: 'Or' };

export function MedalChecklist({
  nodeId,
  tier,
  locked,
  objectives,
  state,
  onClaim,
}: {
  nodeId: string;
  tier: NonNullable<WorkshopDetails['medals']>[number]['tier'];
  locked: boolean;
  objectives: readonly string[];
  state: NonNullable<WorkshopDetails['bronze']>;
  onClaim: (result: BronzeClaim) => void;
}) {
  const label = labels[tier];
  const [checked, setChecked] = useState<number[]>([]);
  const [earned, setEarned] = useState(state.earned);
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
    if (!complete || earned || busy || locked) return;
    setBusy(true);
    setError('');
    try {
      const response = await fetch(
        `/api/experiments/${nodeId}/medals/${tier}/claim`,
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
        throw new Error(
          'Confirme tous les critères du palier avant de valider.',
        );
      if (!response.ok)
        throw new Error('La validation a échoué. Réessaie dans un instant.');
      const result: BronzeClaim = await response.json();
      setEarned(true);
      setReward(result.xpGained);
      onClaim(result);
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
      <fieldset disabled={earned || busy || locked}>
        <legend>
          <Medal tier={tier} />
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
          {label} obtenu
        </p>
      ) : (
        <>
          <p>
            {locked
              ? 'Valide d’abord les paliers précédents.'
              : 'Confirme chaque critère pour valider ta réalisation.'}
          </p>
          <Button
            variant="primary"
            disabled={!complete || busy}
            onClick={() => void claim()}
          >
            {busy
              ? 'Validation…'
              : tier === 'bronze'
                ? 'Valider le Bronze'
                : `Valider le palier ${label}`}
          </Button>
        </>
      )}
      {error && <p role="alert">{error}</p>}
      <RewardDialog
        dialogRef={dialogRef}
        tier={tier}
        title={`Médaille ${label} obtenue`}
        xp={reward}
        onClose={() => resultRef.current?.focus()}
      />
    </div>
  );
}
