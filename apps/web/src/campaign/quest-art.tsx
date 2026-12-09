import { useState } from 'react';
import type { CSSProperties } from 'react';
import { playCampaignSound } from '../audio/campaign-audio';
import { isQuestSignal, questArt } from './quest-model';
import type { DisplayStatus, MapNode } from './model';
import './quest-art.css';

const outlines = {
  satellite:
    'M29 24h14v24H29z M18 29H5v14h13z M67 29H54v14h13z M18 36h11m14 0h11 M36 24V11m-5 5h10 M36 48v11',
  station:
    'M36 13 56 24v24L36 59 16 48V24z M36 24l10 6v12l-10 6-10-6V30z M16 24l10 6m20 0 10-6m0 24-10-6m-20 0-10 6 M36 13V6m0 53v7',
  probe:
    'M36 11 45 27v18l-9 12-9-12V27z M27 31l-13 9v9l13-4m18-14 13 9v9l-13-4 M33 29h6v9h-6z M32 55l-4 9m12-9 4 9',
  anomaly:
    'M36 10c17 0 26 10 26 24S51 59 37 59 12 50 12 38s9-22 22-22 19 8 19 18-7 17-17 17-17-6-17-14 6-13 14-13 12 4 12 11-6 10-10 10-8-4-8-8 3-7 6-7l5 4',
  laboratory:
    'M12 30 36 16l24 14v21L36 64 12 51z M12 30l24 14 24-14M36 44v20M24 23l24 14m-24 0 24-14m-30 20 9 5m18 0 9-5 M29 19V9h14v10',
};

export function QuestObject({
  id,
  status,
  signal = false,
  revealed = false,
}: {
  id: string;
  status: DisplayStatus;
  signal?: boolean;
  revealed?: boolean;
}) {
  const visual = questArt(id);
  const css = { '--quest-glow': visual.color } as CSSProperties;
  return (
    <svg
      className="quest-object"
      data-quest-object={visual.family}
      data-quest-state={signal ? 'signal' : status}
      data-quest-reveal={revealed ? '' : undefined}
      style={css}
      viewBox="0 0 72 72"
      aria-hidden="true"
      focusable="false"
    >
      <circle
        className="quest-object-orbit"
        cx="36"
        cy="36"
        r={signal ? 26 : 31}
      />
      {signal ? (
        <path
          className="quest-object-signal"
          d="M22 38h7l4-9 5 15 4-6h8m-14-19V12m0 48v-7"
        />
      ) : (
        <>
          <path className="quest-object-body" d={outlines[visual.family]} />
          <circle className="quest-object-core" cx="36" cy="36" r="3.5" />
          {status === 'locked' && (
            <path
              className="quest-object-badge"
              d="M54 55v-4a4 4 0 0 1 8 0v4m-10 0h12v9H52z"
            />
          )}
          {(status === 'completed' || status === 'mastered') && (
            <path className="quest-object-badge" d="m51 58 5 5 10-12" />
          )}
          {status === 'in_progress' && (
            <path className="quest-object-badge" d="M56 51v12l9-6z" />
          )}
        </>
      )}
    </svg>
  );
}

export function useQuestSignals() {
  const [discovered, setDiscovered] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const [latest, setLatest] = useState<string>();

  function selectQuest(node: MapNode) {
    if (!isQuestSignal(node, discovered.has(node.id))) {
      setLatest(undefined);
      return;
    }
    setDiscovered((previous) => new Set([...previous, node.id]));
    setLatest(node.id);
    playCampaignSound(
      questArt(node.id).family === 'anomaly' ? 'anomaly' : 'discovery',
    );
  }

  return {
    selectQuest,
    signal: (node: MapNode) => isQuestSignal(node, discovered.has(node.id)),
    reveal: (node: MapNode, selectedId?: string) =>
      latest === node.id && selectedId === node.id,
    announcement: (selectedId?: string) =>
      latest !== undefined && latest === selectedId
        ? `${questArt(latest).reveal} · ${questArt(latest).name}`
        : '',
  };
}

export function QuestBrief({
  id,
  status,
  xp,
  xpCap,
}: {
  id: string;
  status: DisplayStatus;
  xp?: number;
  xpCap?: number;
}) {
  const visual = questArt(id);
  return (
    <div className="quest-brief">
      <QuestObject id={id} status={status} />
      <div>
        <p className="quest-brief-title">
          {visual.label} · {visual.name}
        </p>
        <p>
          Récompense prévue · {xpCap !== undefined && 'jusqu’à '}
          {Math.min(xp ?? 40, xpCap ?? Infinity)} XP
        </p>
        {xpCap !== undefined && (
          <small>Plafond cumulé des quêtes · {xpCap} XP</small>
        )}
      </div>
    </div>
  );
}
