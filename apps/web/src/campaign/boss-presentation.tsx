import { useId } from 'react';
import './boss-presentation.css';

const bossSignals = {
  'boss-01': [
    'Confinement particulaire',
    '#60e9ff',
    'M11 45a34 14 0 1 1 68 0 34 14 0 1 1-68 0M26 17c10-9 29 4 41 22s15 35 5 41S44 76 32 58 16 24 26 17Zm16 18h6l6 10-6 10h-6l-6-10Z M15 71l8-6m42-41 9-7',
  ],
  'boss-02': [
    'Chambre gravitationnelle',
    '#ffc083',
    'M9 29h72M13 44h64M20 59h50M30 74h30M18 18C17 43 23 67 45 80 67 67 73 43 72 18M32 17c0 25 3 48 13 63 10-15 13-38 13-63M45 18v62M31 27a14 10 0 1 0 28 0 14 10 0 1 0-28 0',
  ],
  'boss-03': [
    'Circuit des générations',
    '#ffa1bd',
    'M10 62l13-38 25-8 25 12 7 28-23 23-22-9 2-17 16-8m-38 21 15 13 30 5 26-23-8-35-31-16-29 10L7 58m42-18 10 2-5 9',
  ],
  'boss-04': [
    'Couloir neuronal',
    '#b9a2ff',
    'M13 24h18v13H13Zm0 31h18v13H13Zm24-36h17v15H37Zm0 38h17v15H37Zm24-21h17v19H61ZM31 29l6-3m-6 7 8 25m-8 4 8-30m-8 31 6 1m17-35 7 14m-7 21 7-14',
  ],
  'boss-05': [
    'Secteur hors entraînement',
    '#ff9878',
    'M9 66h32V46h22V25h18M10 51l14-17 12 17m7-20 8-10 8 10M13 76h66M64 13h12v10m-3 17 10-4m-10 12 10-4',
  ],
  'boss-06': [
    'Arène heuristique',
    '#8cf0bd',
    'M15 15h60v60H15Zm15 0v60m15-60v60m15-60v60M15 30h60M15 45h60M15 60h60M19 48h23v10H30v13H19Zm31-30h20v10H60v12H50Z',
  ],
  'boss-07': [
    'Passage temporel',
    '#77dcf0',
    'M9 18h72m-72 13h72m-72 28h72m-72 13h72M20 44h15m20 0h15M45 78V13m-9 14 9-12 9 12M14 54v11m62-41v11',
  ],
  'boss-08': [
    'Biosphère autonome',
    '#abe77d',
    'M45 10 76 25v40L45 80 14 65V25Zm0 57V34m0 12L27 32m18 19 18-21m-18 28-15-8m15 7 16-9M23 27h6v6h-6Zm40-4h7v7h-7Zm-4 23h7v7h-7Zm-33 1h7v7h-7Z',
  ],
  'boss-09': [
    'Relais de coopération',
    '#ffca76',
    'M45 10 79 30v31L45 80 11 61V30ZM45 10v70m34-50L11 61m0-31 68 31M37 37h16v16H37Z M16 32h6m46 24h7m-59 0h7m44-20h7',
  ],
  'boss-10': [
    'Banc hydrodynamique',
    '#75d9ef',
    'M9 30q12-12 24 0t24 0 24 0M9 47q12-12 24 0t24 0 24 0M9 64q12-12 24 0t24 0 24 0M18 47l16-12 17 12-17 12Zm33 0 16-9v18Z',
  ],
  'boss-11': [
    'Ascension instrumentée',
    '#c4d6ff',
    'M10 77 30 49l13 13 18-49 19 64ZM27 71h20V55h15V38h11M16 43l9-10 9 10m-9-10v20M56 19l9-10 9 10',
  ],
  'boss-12': [
    'Observatoire du vivant',
    '#d2eaa3',
    'M11 68V42c0-20 13-30 34-32 21 2 34 12 34 32v26L45 82ZM45 10v72M11 42h68M24 54l8-12 9 12Zm26 6 10-14 9 14M21 57v9h13m24-33h12',
  ],
} as const;

function signalFor(id: string) {
  return Object.hasOwn(bossSignals, id)
    ? bossSignals[id as keyof typeof bossSignals]
    : undefined;
}

export function BossArtwork({ id }: { id: string }) {
  const gradient = useId();
  const signal = signalFor(id);
  if (!signal) return null;
  const [, light, shape] = signal;
  return (
    <svg
      viewBox="0 0 90 90"
      className="boss-artwork"
      aria-hidden="true"
      data-boss-art={id}
    >
      <defs>
        <radialGradient id={gradient}>
          <stop stopColor={light} stopOpacity=".22" />
          <stop offset="1" stopColor="#0d192d" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="45" cy="45" r="44" fill={`url(#${gradient})`} />
      <path
        d="M5 33V17L17 5h16m24 0h16l12 12v16m0 24v16L73 85H57m-24 0H17L5 73V57Z"
        fill="none"
        stroke={light}
        strokeOpacity=".55"
      />
      <path
        d={shape}
        fill="none"
        stroke="#101c2c"
        strokeWidth="5.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d={shape}
        fill="none"
        stroke={light}
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function BossBriefing({
  id,
  completed = false,
  checked,
  total,
}: {
  id: string;
  completed?: boolean;
  checked?: number;
  total?: number;
}) {
  const signal = signalFor(id);
  if (!signal) return null;
  const progress = total !== undefined && total > 0;
  const count = completed ? total : (checked ?? 0);
  return (
    <div className="boss-briefing" data-completed={completed}>
      <BossArtwork id={id} />
      <div>
        <p className="sa-eyebrow">
          {completed ? 'Synthèse validée' : 'Mission de synthèse'}
        </p>
        <strong>{signal[0]}</strong>
        {progress && (
          <div className="boss-briefing-progress">
            <progress
              aria-label="Critères vérifiés"
              value={count}
              max={total}
            />
            <span>
              {count} / {total} critères vérifiés
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
