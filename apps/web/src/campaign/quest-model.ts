import type { MapNode } from './model';

const families = {
  satellite: {
    label: 'Satellite',
    color: '#b88aff',
    reveal: 'Objet identifié',
  },
  station: {
    label: 'Station orbitale',
    color: '#7de2f0',
    reveal: 'Station activée',
  },
  probe: {
    label: 'Sonde scientifique',
    color: '#ffc98e',
    reveal: 'Objet identifié',
  },
  anomaly: { label: 'Anomalie', color: '#f5a2df', reveal: 'Anomalie révélée' },
  laboratory: {
    label: 'Laboratoire orbital',
    color: '#a8e8b0',
    reveal: 'Station activée',
  },
} as const;

type QuestFamily = keyof typeof families;

const metadata = new Map<string, { family: QuestFamily; name: string }>([
  ['quest-world-01', { family: 'station', name: 'Atelier de particules' }],
  ['quest-world-02', { family: 'laboratory', name: 'Banc de lancement' }],
  ['quest-world-03', { family: 'probe', name: 'Balise de circuit' }],
  ['quest-world-04', { family: 'laboratory', name: 'Observatoire neuronal' }],
  ['quest-world-05', { family: 'station', name: 'Arène orbitale' }],
  ['quest-world-06', { family: 'station', name: 'Arène des stratégies' }],
  ['quest-world-07', { family: 'anomaly', name: 'Perturbation du trafic' }],
  [
    'quest-world-08',
    { family: 'satellite', name: 'Observatoire des populations' },
  ],
  ['quest-world-09', { family: 'laboratory', name: 'Archive comparée' }],
  ['quest-world-10', { family: 'probe', name: 'Sonde des courants' }],
  ['quest-world-11', { family: 'satellite', name: 'Observatoire des reliefs' }],
  ['quest-world-12', { family: 'laboratory', name: 'Chambres jumelles' }],
  ['quest-comete-neon', { family: 'anomaly', name: 'Comète fluorescente' }],
  ['quest-fontaine', { family: 'station', name: 'Module à émission continue' }],
  ['quest-confettis', { family: 'probe', name: 'Propulseur à dispersion' }],
  ['quest-attracteur', { family: 'anomaly', name: 'Singularité de capture' }],
  ['quest-ralenti', { family: 'satellite', name: 'Horloge orbitale' }],
]);

export function resolveQuestArt(input: unknown) {
  if (
    typeof input === 'object' &&
    input !== null &&
    'family' in input &&
    typeof input.family === 'string' &&
    Object.hasOwn(families, input.family) &&
    'name' in input &&
    typeof input.name === 'string' &&
    input.name.trim().length > 0 &&
    input.name.length <= 80
  ) {
    const family = input.family as QuestFamily;
    return { family, name: input.name.trim(), ...families[family] };
  }
  return {
    family: 'satellite' as const,
    name: 'Balise secondaire',
    ...families.satellite,
  };
}

export function questArt(id: string) {
  return resolveQuestArt(metadata.get(id));
}

export function isQuestSignal(
  node: Pick<MapNode, 'kind' | 'status' | 'publicationLabel'>,
  discovered: boolean,
) {
  return (
    node.kind === 'quest' &&
    node.status === 'available' &&
    !node.publicationLabel &&
    !discovered
  );
}
