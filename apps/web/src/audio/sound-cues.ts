type Cue = {
  wave: OscillatorType;
  pitches: readonly number[];
  span: number;
  spacing: number;
};

export const campaignCues = {
  selection: { wave: 'sine', pitches: [380, 515], span: 0.1, spacing: 0.044 },
  navigation: { wave: 'sine', pitches: [390, 310], span: 0.12, spacing: 0.05 },
  travel: {
    wave: 'triangle',
    pitches: [110, 147, 220],
    span: 0.34,
    spacing: 0.1,
  },
  arrival: { wave: 'sine', pitches: [262, 392], span: 0.28, spacing: 0.1 },
  discovery: {
    wave: 'triangle',
    pitches: [196, 294, 440],
    span: 0.34,
    spacing: 0.09,
  },
  anomaly: { wave: 'sine', pitches: [160, 277, 156], span: 0.24, spacing: 0.1 },
  bronze: {
    wave: 'sine',
    pitches: [262, 330, 392],
    span: 0.22,
    spacing: 0.066,
  },
  silver: {
    wave: 'sine',
    pitches: [294, 440, 587],
    span: 0.27,
    spacing: 0.073,
  },
  gold: {
    wave: 'triangle',
    pitches: [262, 392, 523, 659],
    span: 0.33,
    spacing: 0.084,
  },
  medal: { wave: 'sine', pitches: [262, 330, 392], span: 0.22, spacing: 0.066 },
  success: {
    wave: 'sine',
    pitches: [330, 392, 587],
    span: 0.23,
    spacing: 0.065,
  },
  skill: { wave: 'sine', pitches: [240, 320, 480], span: 0.21, spacing: 0.053 },
  quest: { wave: 'sine', pitches: [247, 330, 494], span: 0.23, spacing: 0.078 },
  level: {
    wave: 'triangle',
    pitches: [220, 330, 440, 554],
    span: 0.3,
    spacing: 0.082,
  },
  boss: {
    wave: 'triangle',
    pitches: [131, 196, 262, 392],
    span: 0.38,
    spacing: 0.104,
  },
  unlock: {
    wave: 'triangle',
    pitches: [147, 220, 294, 440],
    span: 0.39,
    spacing: 0.107,
  },
  reward: {
    wave: 'sine',
    pitches: [262, 392, 523],
    span: 0.26,
    spacing: 0.075,
  },
} satisfies Record<string, Cue>;

export type CampaignSound = keyof typeof campaignCues;
