import { local } from '../language';
import type { DisplayStatus, MapNode } from '../../../web/src/campaign/model';

const images = import.meta.glob<string>(
  '../../../web/public/visual/planets/world-??-mobile.webp',
  { eager: true, import: 'default', query: '?url' },
);
export const primaryWorld = 'world-02';
export const unlockWorld = 'world-04';

export function worldArt(id: string) {
  return images[`../../../web/public/visual/planets/${id}-mobile.webp`];
}

const titles = [
  ['Aube', 'Dawn'],
  ['Nacre', 'Nacre'],
  ['Cirrus', 'Cirrus'],
  ['Écho', 'Echo'],
  ['Lisière', 'Frontier'],
  ['Opale', 'Opal'],
  ['Marée', 'Tide'],
  ['Orbe', 'Orb'],
  ['Delta', 'Delta'],
  ['Sillage', 'Wake'],
  ['Prisme', 'Prism'],
  ['Lointain', 'Far Reach'],
];
export function worlds(complete: boolean): MapNode[] {
  return titles.map(([fr, en], index) => {
    const number = String(index + 1).padStart(2, '0');
    const status =
      index === 0 || (index === 1 && complete)
        ? 'completed'
        : index === 1 || (index === 3 && complete)
          ? 'available'
          : index === 2
            ? 'in_progress'
            : 'locked';
    return {
      id: `world-${number}`,
      title: local(fr!, en!),
      kind: 'world',
      status,
      number,
      prerequisites:
        index === 0
          ? []
          : [
              index === 2
                ? 'world-01'
                : index === 3
                  ? primaryWorld
                  : `world-${String(index).padStart(2, '0')}`,
            ],
    };
  });
}
export function activityNodes(complete: boolean): MapNode[] {
  return [
    {
      id: 'exp-007',
      title: local('Étalonner le capteur', 'Calibrate the sensor'),
      kind: 'experience',
      status: 'completed',
      number: '01',
      prerequisites: [],
    },
    {
      id: 'exp-008',
      title: local('Champ d’ondes', 'Wave field'),
      kind: 'experience',
      status: complete ? 'completed' : 'available',
      number: '02',
      prerequisites: ['exp-007'],
    },
    {
      id: 'exp-009',
      title: local('Relais orbital', 'Orbital relay'),
      kind: 'experience',
      status: complete ? 'available' : 'locked',
      number: '03',
      prerequisites: ['exp-008'],
    },
    {
      id: 'demo-quest',
      title: local('Signal secondaire', 'Secondary signal'),
      kind: 'quest',
      status: 'in_progress',
      number: '',
      prerequisites: ['exp-007'],
    },
    {
      id: 'boss-02',
      title: local('Synthèse du système', 'System synthesis'),
      kind: 'boss',
      status: 'locked',
      number: '',
      prerequisites: ['exp-009'],
    },
  ];
}
export const demoStatus: Record<DisplayStatus, string> = {
  locked: local('Verrouillé', 'Locked'),
  available: local('Disponible', 'Available'),
  in_progress: local('En cours', 'In progress'),
  completed: local('Terminé', 'Completed'),
  mastered: local('Maîtrisé', 'Mastered'),
  unknown: local('Inconnu', 'Unknown'),
};
