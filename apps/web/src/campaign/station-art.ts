// Orthographic instrument profiles on a 64 × 64 plate, indexed by catalogue ID.
type Instrument = { name: string; profile: string; family: number };

const families = [
  [
    [
      'exp-007',
      'Collecteur à rebonds',
      'M10 15H54L44 43H20ZM21 20v5m11-7v10m11-8v5M22 35l10 10 10-10',
    ],
    [
      'exp-008',
      'Orrery',
      'M9 33a23 13 0 1 0 46 0 23 13 0 1 0-46 0m7 0a16 8 0 1 0 32 0 16 8 0 1 0-32 0m12 0a4 4 0 1 0 8 0 4 4 0 1 0-8 0m21-9h5m-38 17h5',
    ],
    [
      'exp-009',
      'Chambre de collision',
      'M11 20h42v24H11Zm9 12a6 6 0 1 0 12 0 6 6 0 1 0-12 0m16 0a5 5 0 1 0 10 0 5 5 0 1 0-10 0M16 14l9 6m23 30-7-6',
    ],
    [
      'exp-010',
      'Pendule double',
      'M14 13h36M29 13l9 17-11 13m7-13h8m-19 13h8M11 43q12 12 30 8m5-31q9 8 4 24',
    ],
    [
      'exp-011',
      'Cadre de rupture',
      'M12 12h40v40H12Zm0 10h40M12 32h14m13 0h13M12 42h40M22 12v40m10-40v12l-7 12 14-7-7 13v10m10-40v40',
    ],
    [
      'exp-012',
      'Bassin souple',
      'M9 40q23 14 46 0M12 37q-1-11 9-13l9-10 15 8 6 14q-1 16-25 12-10-2-14-11Zm9-13 9 10 15-12m-15 12-4 14',
    ],
    [
      'exp-013',
      'Bras articulé',
      'M9 49h17M18 49l8-21 17-9 10 10m-27-1 9 15h14m-9-24a4 4 0 1 0 8 0 4 4 0 1 0-8 0m-18 9a4 4 0 1 0 8 0 4 4 0 1 0-8 0',
    ],
    [
      'exp-014',
      'Plateforme physique',
      'M8 41l24-12 24 12-24 13Zm9-12 9-12 8 12Zm23-13h10v12H40ZM32 40v14',
    ],
  ],
  [
    [
      'exp-015',
      'Archive cible',
      'M10 15h29v32H10Zm8 8h13m-13 8h8m-8 8h12m10-5h12m-6-6 6 6-6 6',
    ],
    [
      'exp-016',
      'Atelier de mutation',
      'M10 46V18l22-8 22 8v28l-22 8Zm6-5 10-19 8 10 10-13 6 20l-18 8Z',
    ],
    [
      'exp-017',
      'Banc de fusée',
      'M32 9q13 13 8 26l-8 7-8-7q-5-13 8-26Zm-8 17-9 13 9-4m16-9 9 13-9-4m-8 11v9m-5-8-4 7m14-7 4 7',
    ],
    [
      'exp-018',
      'Piste de sélection',
      'M10 45l8-16 13-4 6-12 17 10-11 18-12 10Zm9-7 10-7 5 4-10 7Zm20-13 6-7m-2 12 6-8',
    ],
  ],
  [
    [
      'exp-019',
      'Sommateur',
      'M8 15h9v8H8Zm0 14h9v8H8Zm0 14h9v8H8Zm9-32 15 10m-15 0h12m-12 14 15-10m-4-4a8 8 0 1 0 16 0 8 8 0 1 0-16 0m16 0h12',
    ],
    [
      'exp-020',
      'Pont XOR',
      'M9 17h13l9 31h12l12-15m-46 15h13l9-31h12l12 16m-28 0h9',
    ],
    [
      'exp-021',
      'Lecteur matriciel',
      'M13 13h38v38H13Zm8 8h22v22H21Zm5 4h11v7H26v7h11m13-28v9m-37 33v-9',
    ],
    [
      'exp-022',
      'Chambre de décision',
      'M10 29l13 3 12-8-4 14-14 3Zm26-14h14v11H36Zm5 32h13v-9H41m-6-12 8-7m-10 18 9 9',
    ],
  ],
  [
    [
      'exp-023',
      'Rampe de saut',
      'M7 48h14l10-17 10 17h16M9 35l21-19 18 7m-23-8 6 1-1 6',
    ],
    [
      'exp-024',
      'Fabrique de secteurs',
      'M8 44h13V31h13V20h13V10h9v40H8Zm0-27h13m-6-6v12',
    ],
    [
      'exp-025',
      'Mât de télémétrie',
      'M16 49l16-18 16 18Zm16-18V12M13 21l8 5m30-5-8 5M24 13q8-10 16 0',
    ],
    [
      'exp-026',
      'Baie de lots',
      'M9 16h46v31H9Zm8 8h7v7h-7Zm12 0h7v7h-7Zm12 0h7v7h-7Zm-24 12h7m5 0h7m5 0h7',
    ],
    [
      'exp-027',
      'Sélecteur de réseaux',
      'M10 32h10l10-15h14m-24 15 10 15h14m-11-30 11 30m-11 0 11-30m0 0h10m-10 30h10',
    ],
    [
      'exp-028',
      'Passerelle inconnue',
      'M8 46h13V33h13V21h22m-44 4 16-10 12 5 14-12m-12 4 12-4-4 11',
    ],
  ],
  [
    [
      'exp-029',
      'Puits de montage',
      'M13 12h38v39H13Zm8 36V35h8v8h8V30h8v18M27 18h8v7h8',
    ],
    [
      'exp-030',
      'Table des placements',
      'M10 19l17-10 17 10-17 10Zm0 14 17 10 17-10m-34 7 17 10 17-10m4-15 8 7-8 7',
    ],
    [
      'exp-031',
      'Balance de profils',
      'M10 49V33h8v16m5 0V22h8v27m5 0V35h8v14m5 0V13h7v36M8 50h50',
    ],
    [
      'exp-032',
      'Console de réglage',
      'M12 12h40v40H12Zm9 8v24m11-24v24m11-24v24m-26-16h8m3 8h8m3-12h8',
    ],
    [
      'exp-033',
      'Arène comparative',
      'M8 20h19v26H8Zm29 0h19v26H37ZM16 39V28m5 10v-6m23 5V24m6 13V27M27 33h10',
    ],
  ],
  [
    [
      'exp-034',
      'Module labyrinthe',
      'M11 11h42v42H11Zm7 7h20v8H26v17h14V34h8m-30 1v12',
    ],
    [
      'exp-035',
      'Aiguillage de recherche',
      'M10 32h11l11-16h20m-31 16h31m-31 0 11 16h20m-5-36 5 4-5 4m0 8 5 4-5 4m0 8 5 4-5 4',
    ],
    [
      'exp-036',
      'Passage transversal',
      'M9 17h46m-46 30h46M9 27h46m-46 10h46M31 12v40m-7-13 7 8 7-8',
    ],
    [
      'exp-037',
      'Radar de trajectoires',
      'M11 44h42V20H11Zm6-6c8 0 9-12 18-12 7 0 7 4 14 4m-8 5 8-5-7-5',
    ],
    [
      'exp-038',
      'Horloge de passage',
      'M12 32a20 20 0 1 0 40 0 20 20 0 1 0-40 0m20-14v14l10 6M8 32h8m32 0h8',
    ],
    [
      'exp-039',
      'Pilote autonome',
      'M12 40l8-17h24l8 17-10 6H22Zm13-5 7-8 7 8m11-11 7-5m-42 5-7-5',
    ],
  ],
  [
    [
      'exp-040',
      'Nid de prospection',
      'M18 37l14-17 14 17-14 12Zm14-17v-8m-14 25-8 4m36-4 8 4M23 18l-7-7m25 7 7-7',
    ],
    [
      'exp-041',
      'Diffuseur de piste',
      'M10 45q8-30 24-23t20-11M10 52q12-23 27-19t17-13m-4-9h4v4',
    ],
    [
      'exp-042',
      'Enceinte de poursuite',
      'M8 32q16-21 31-14L29 32l10 14Q23 50 8 32Zm36 0 12-8v16Z',
    ],
    [
      'exp-043',
      'Incubateur bifurqué',
      'M14 15h36v34H14Zm18 5v10m0 0-9 11m9-11 9 11m-20 1h4m14 0h4',
    ],
    [
      'exp-044',
      'Chambre de compromis',
      'M32 11l22 36H10Zm0 9v20m-13 0 13-8 13 8m-16-3h6',
    ],
    [
      'exp-045',
      'Observatoire saisonnier',
      'M12 32a20 20 0 1 0 40 0 20 20 0 1 0-40 0m20-20v40M12 32h40m-32-12 4 4m17 16 4 4',
    ],
    [
      'exp-046',
      'Biosphère fermée',
      'M10 44V29q0-17 22-18 22 1 22 18v15L32 54Zm11-3 11-13 11 13m-11-13V18',
    ],
  ],
  [
    [
      'exp-047',
      'Table des gains',
      'M11 11h42v42H11Zm21 0v42m-21-21h42m-34-12h7m12 0h7m-26 22h7m12 0h7',
    ],
    [
      'exp-048',
      'Quai de partage',
      'M10 16h15v14H10Zm29 18h15v14H39ZM18 30v11h16m-6-5 6 5-6 5m18-12V23H30m6 5-6-5 6-5',
    ],
    [
      'exp-049',
      'Barrage stratégique',
      'M9 42h13l10-21 10 21h13M10 20l11 9m33-9-11 9M28 15h8',
    ],
    [
      'exp-050',
      'Archives de réputation',
      'M11 18l21-7 21 7v9l-21 7-21-7Zm0 18 21 7 21-7m-42 9 21 7 21-7',
    ],
    [
      'exp-051',
      'Relais communautaire',
      'M32 31 16 15m16 16 16-16M32 31 16 47m16-16 16 16M12 11h8v8h-8Zm32 0h8v8h-8ZM12 43h8v8h-8Zm32 0h8v8h-8Z',
    ],
    [
      'exp-052',
      'Plateforme de coopération',
      'M9 34l13-16 10 11 10-11 13 16-13 13-10-11-10 11Zm12 0h22',
    ],
  ],
  [
    [
      'exp-053',
      'Armature de nage',
      'M8 34l13-10 10 10 10-8 15 7-15 9-10-8-10 8Zm11-10v18m22-16v16',
    ],
    [
      'exp-054',
      'Banc de contraction',
      'M9 24h9v16H9Zm37 0h9v16h-9ZM18 32l6-8 6 16 6-16 6 16 4-8',
    ],
    [
      'exp-055',
      'Tunnel hydrodynamique',
      'M9 16h46v32H9Zm5 9h12m-12 14h12m6-12 14 5-14 5Zm12-7h7m-7 24h7',
    ],
    [
      'exp-056',
      'Moule morphologique',
      'M10 29l15-14 10 15 18-8-11 18-19 10Zm15-14 2 25 15 0',
    ],
    [
      'exp-057',
      'Synchroniseur de nage',
      'M9 20q7-9 14 0t14 0 14 0m-42 13q7-9 14 0t14 0 14 0m-41 13q7-9 14 0t14 0 14 0',
    ],
    [
      'exp-058',
      'Arche d’espèces',
      'M10 48V31q0-17 22-20 22 3 22 20v17M16 36l8-4 7 4-7 4Zm18-10 8-4 7 4-7 4Z',
    ],
  ],
  [
    [
      'exp-059',
      'Banc de marche',
      'M12 49h40M19 48l6-13 7-6 7 6 6 13m-20-13-7-9m21 9 7-9M32 29V13',
    ],
    [
      'exp-060',
      'Pince d’adhérence',
      'M13 49h38m-19 0V29m0 0L18 17l-5 8m19 4 14-12 5 8m-27-13h16',
    ],
    [
      'exp-061',
      'Tour d’appuis',
      'M15 51h34V13H39v9h-8v9h-8v9h-8Zm-2-20V15m-5 6 5-6 5 6',
    ],
    [
      'exp-062',
      'Banc de locomotion',
      'M9 45h46M14 35l8-10 9 8 9-13 10 7m-11-7 8-4m-17 6 5 5',
    ],
    [
      'exp-063',
      'Crête des grimpeurs',
      'M8 48l14-26 10 13 11-22 13 35Zm17-14 8-7m4-3 7 3M43 13v-5',
    ],
  ],
  [
    [
      'exp-064',
      'Dôme des biomes',
      'M9 48V30q2-17 23-19 21 2 23 19v18Zm15-29v29m16-28v28m-31-9h46',
    ],
    [
      'exp-065',
      'Sonde d’environnement',
      'M28 10h8v35h-8Zm-8 8h8m8 7h8m-24 8h8m-3 15h14M11 18l8 8m34-8-8 8',
    ],
    [
      'exp-066',
      'Enclos des niches',
      'M11 15h42v34H11Zm14 0v34m14-34v34m-24-9 7-12m7 4h7m7 4 6-11',
    ],
    [
      'exp-067',
      'Chambre climatique',
      'M11 32h42m-21-21v42M17 17l30 30m-30 0 30-30m-25 15a10 10 0 1 0 20 0 10 10 0 1 0-20 0',
    ],
    [
      'exp-068',
      'Observatoire migratoire',
      'M9 24h12l8 8-8 8H9Zm22 8h22m-9-8 9 8-9 8m-17-24h11m-11 32h11',
    ],
    [
      'exp-069',
      'Laboratoire de vie',
      'M32 9l21 12v23L32 55 11 44V21Zm0 12 11 6v11l-11 6-11-6V27Zm0 0V9m11 29 10 6m-32-6-10 6',
    ],
  ],
] as const;

export const stationArt = new Map<string, Instrument>();
for (const [family, entries] of families.entries()) {
  for (const [id, name, profile] of entries) {
    stationArt.set(id, { name, profile, family });
  }
}
