import { useEffect, useRef } from 'react';
import type { BronzeClaim } from '@simulation-academy/domain';
import { Badge, RewardDialog } from '@simulation-academy/ui';
import { playCampaignSound } from '../audio/campaign-audio';

type MedalTier = 'bronze' | 'silver' | 'gold';
const labels = {
  success: 'Succès',
  skill: 'Compétence',
  unlock: 'Monde débloqué',
};

export function RewardPresentation({
  result,
  tier,
  kind,
  title,
  onClose,
}: {
  result: BronzeClaim | undefined;
  tier?: MedalTier;
  kind?: 'boss' | 'quest';
  title: string;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!result || !dialog || dialog.open || !dialog.showModal) return;
    dialog.showModal();
    const milestone =
      result.presentation?.milestones.find(({ kind }) => kind === 'unlock') ??
      result.presentation?.milestones[0];
    playCampaignSound(milestone?.kind ?? kind ?? tier ?? 'reward');
  }, [result, kind, tier]);

  if (!result) return null;
  const milestones = result.presentation?.milestones ?? [];
  return (
    <RewardDialog
      dialogRef={ref}
      kind={kind}
      tier={tier}
      title={title}
      xp={result.xpGained}
      onClose={onClose}
    >
      {milestones.length > 0 && (
        <ul
          className="workshop-reward-milestones"
          aria-label="Nouvelles récompenses"
        >
          {milestones.map(({ id, title, kind }) => (
            <li key={`${kind}:${id}`}>
              <Badge tone={kind === 'unlock' ? 'warning' : 'discovery'}>
                {labels[kind]}
              </Badge>
              {kind === 'unlock' ? (
                <a href={`/campaign?destination=${encodeURIComponent(id)}`}>
                  {title}
                </a>
              ) : (
                <span>{title}</span>
              )}
            </li>
          ))}
        </ul>
      )}
    </RewardDialog>
  );
}

export function isNewReward(result: BronzeClaim) {
  return result.presentation?.fresh ?? result.xpGained > 0;
}
