import { useId } from 'react';
import type { ReactNode, Ref } from 'react';
import { Button, ProgressBar } from './primitives.js';

type MedalTier = 'bronze' | 'silver' | 'gold';
const medalLabels = {
  bronze: 'Bronze',
  silver: 'Argent',
  gold: 'Or',
} satisfies Record<MedalTier, string>;

export function Medal({ tier }: { tier: MedalTier }) {
  return (
    <span className="sa-medal" data-tier={tier}>
      <span className="sa-medal-mark" aria-hidden="true" />
      {medalLabels[tier]}
    </span>
  );
}

export function XPBar({ value, max }: { value: number; max: number }) {
  return (
    <ProgressBar
      label="Progression XP"
      value={value}
      max={max}
      valueText={`${value} / ${max} XP`}
    />
  );
}

export function AchievementToast({ message }: { message: string }) {
  return (
    <div role="status" className="sa-toast">
      {message && <span>{message}</span>}
    </div>
  );
}

export function RewardDialog({
  dialogRef,
  tier,
  title,
  xp,
  onClose,
  kind,
  children,
}: {
  dialogRef: Ref<HTMLDialogElement>;
  tier?: MedalTier;
  kind?: 'boss' | 'quest';
  children?: ReactNode;
  title: string;
  xp: number;
  onClose?: () => void;
}) {
  const titleId = useId();
  const descriptionId = useId();
  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      className="sa-reward"
      data-reward={kind ?? tier}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
    >
      {tier && <Medal tier={tier} />}
      {kind && (
        <div className="sa-reward-signal" aria-hidden="true">
          {kind === 'boss' ? '⬡' : '◇'}
        </div>
      )}
      <h2 id={titleId}>{title}</h2>
      <p id={descriptionId}>
        {xp > 0 ? `+${xp} XP` : 'Validation enregistrée · 0 XP supplémentaire'}
      </p>
      {children}
      <form method="dialog">
        <Button type="submit" variant="primary">
          Continuer
        </Button>
      </form>
    </dialog>
  );
}

export function WorldNode({
  label,
  number,
  state,
  selected,
  onSelect,
}: {
  label: string;
  number: string;
  state: 'available' | 'completed' | 'locked';
  selected: boolean;
  onSelect: () => void;
}) {
  const status = {
    available: 'Disponible',
    completed: 'Terminé',
    locked: 'Verrouillé',
  }[state];
  return (
    <button
      type="button"
      className="sa-world"
      data-state={state}
      aria-pressed={selected}
      disabled={state === 'locked'}
      onClick={onSelect}
    >
      <span className="sa-world-orb" aria-hidden="true">
        {number}
      </span>
      <span>{label}</span> <small>{status}</small>
    </button>
  );
}
