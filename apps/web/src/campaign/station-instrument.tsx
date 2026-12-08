import { useId } from 'react';
import { stationArt } from './station-art';

const palettes = [
  '#f0b887',
  '#f593b7',
  '#b9a2ff',
  '#ff9774',
  '#98e5bd',
  '#77dcf0',
  '#a6e383',
  '#ffcb76',
  '#75d9ef',
  '#bed2ff',
  '#d2eaa3',
];

export function StationInstrument({ id }: { id: string }) {
  const gradient = useId();
  const art = stationArt.get(id);
  if (!art) return null;
  const light = palettes[art.family] ?? '#86d7ef';

  return (
    <svg
      viewBox="0 0 80 80"
      className="system-instrument"
      data-instrument={id}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradient} x2="0.85" y2="1">
          <stop stopColor="#829cb8" />
          <stop offset=".37" stopColor="#30455b" />
          <stop offset="1" stopColor="#0d1728" />
        </linearGradient>
      </defs>
      <path
        d="M7 63 17 58h46l10 5-10 8H17Z"
        fill={`url(#${gradient})`}
        stroke="#516c85"
      />
      <path
        d={art.profile}
        transform="translate(8 7)"
        fill="none"
        stroke="#101c2c"
        strokeWidth="8"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path
        d={art.profile}
        transform="translate(8 6)"
        fill="none"
        stroke={`url(#${gradient})`}
        strokeWidth="6"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path
        d={art.profile}
        transform="translate(8 5)"
        fill="none"
        stroke={light}
        strokeWidth="1.8"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path
        d="M24 64h7m4 0h9m5 0h7"
        fill="none"
        stroke={light}
        strokeWidth="1.25"
      />
    </svg>
  );
}
