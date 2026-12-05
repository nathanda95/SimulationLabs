import { useEffect, useState } from 'react';
import { Medal } from '@simulation-academy/ui';
import type { TrophyCollection, TrophyMedal } from '@simulation-academy/domain';

export function OrbitMedals({ worldId }: { worldId: string }) {
  const [open, setOpen] = useState(false);
  const [medals, setMedals] = useState<TrophyMedal[]>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    fetch('/api/trophies', { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error();
        const trophies = (await response.json()) as TrophyCollection;
        const world = trophies.worlds.find(({ id }) => id === worldId);
        if (!controller.signal.aborted) {
          setMedals(
            world?.experiments.flatMap(({ medals }) =>
              medals.filter(({ awardedAt }) => awardedAt),
            ) ?? [],
          );
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [open, worldId]);

  return (
    <details
      onToggle={(event) => {
        setOpen(event.currentTarget.open);
        if (event.currentTarget.open) {
          setMedals(undefined);
          setFailed(false);
        }
      }}
    >
      <summary>Médailles obtenues</summary>
      {failed ? (
        <p role="status">Médailles indisponibles.</p>
      ) : !medals ? (
        <p role="status">Chargement…</p>
      ) : medals.length === 0 ? (
        <p>Aucune médaille dans ce monde.</p>
      ) : (
        <ul className="campaign-orbit-medals">
          {(['bronze', 'silver', 'gold'] as const).map((tier) => (
            <li key={tier}>
              <Medal tier={tier} />{' '}
              {medals.filter((medal) => medal.tier === tier).length}
            </li>
          ))}
        </ul>
      )}
    </details>
  );
}
