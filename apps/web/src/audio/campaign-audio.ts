import {
  getAudioPreferences,
  subscribeToAudioPreferences,
  syncAudioPreferences,
} from './audio-preferences';
import { campaignCues } from './sound-cues';
import type { CampaignSound } from './sound-cues';

type AudioGraph = {
  context: AudioContext;
  master: GainNode;
  effects: GainNode;
  ambience: GainNode;
};

let graph: AudioGraph | undefined;
let effect: { cue: CampaignSound; dispose: () => void } | undefined;
let stopAmbience: (() => void) | undefined;
let sceneAllowsAmbience = false;
let resuming: AudioContext | undefined;
let pending: CampaignSound | undefined;

function outputAllowed() {
  const { enabled, muted, master } = getAudioPreferences();
  return enabled && !muted && master > 0 && !document.hidden;
}

function stopAudio() {
  pending = undefined;
  effect?.dispose();
  effect = undefined;
  stopAmbience?.();
  stopAmbience = undefined;
}

function closeAudio() {
  stopAudio();
  const current = graph;
  graph = undefined;
  resuming = undefined;
  if (current) void current.context.close().catch(() => undefined);
}

function ambientTone({ context, ambience }: AudioGraph) {
  const level = context.createGain();
  const breath = context.createOscillator();
  const depth = context.createGain();
  const foundation = context.createOscillator();
  const overtone = context.createOscillator();
  const mix = context.createGain();

  const now = context.currentTime;
  level.gain.setValueAtTime(0, now);
  level.gain.linearRampToValueAtTime(0.13, now + 1.1);
  breath.frequency.value = 0.15;
  depth.gain.value = 0.026;
  foundation.frequency.value = 55;
  overtone.type = 'triangle';
  overtone.frequency.value = 82.4;
  mix.gain.value = 0.21;

  breath.connect(depth).connect(level.gain);
  foundation.connect(level);
  overtone.connect(mix).connect(level);
  level.connect(ambience);
  for (const voice of [breath, foundation, overtone]) voice.start();

  return () => {
    for (const voice of [breath, foundation, overtone]) {
      voice.stop();
      voice.disconnect();
    }
    depth.disconnect();
    mix.disconnect();
    level.disconnect();
  };
}

function syncGraph() {
  const current = graph;
  if (!current) return;
  const settings = getAudioPreferences();
  if (!settings.enabled) {
    closeAudio();
    return;
  }
  if (!outputAllowed()) {
    current.master.gain.value = 0;
    stopAudio();
    return;
  }

  current.master.gain.value = 0.35 * (settings.master / 100);
  current.effects.gain.value = settings.effects / 100;
  current.ambience.gain.value = settings.atmosphere / 100;
  if (settings.effects === 0) {
    effect?.dispose();
    effect = undefined;
  }

  if (
    sceneAllowsAmbience &&
    settings.ambience &&
    settings.atmosphere > 0 &&
    current.context.state === 'running'
  ) {
    stopAmbience ??= ambientTone(current);
  } else {
    stopAmbience?.();
    stopAmbience = undefined;
  }
}

export function setCampaignAmbience(active: boolean) {
  sceneAllowsAmbience = active;
  syncGraph();
}

export function unlockCampaignAudio() {
  if (!outputAllowed() || typeof AudioContext === 'undefined') return;

  if (!graph) {
    try {
      const context = new AudioContext();
      const master = context.createGain();
      const effects = context.createGain();
      const ambience = context.createGain();
      effects.connect(master);
      ambience.connect(master);
      master.connect(context.destination);
      graph = { context, master, effects, ambience };
    } catch {
      return;
    }
  }

  const context = graph.context;
  if (context.state === 'running') {
    syncGraph();
  } else if (resuming !== context) {
    resuming = context;
    void context.resume().then(
      () => {
        if (resuming !== context) return;
        resuming = undefined;
        const cue = pending;
        pending = undefined;
        syncGraph();
        if (cue) playCampaignSound(cue);
      },
      () => {
        if (resuming !== context) return;
        resuming = undefined;
        pending = undefined;
      },
    );
  }
}

export function setupCampaignAudio(ambienceScene: boolean) {
  setCampaignAmbience(ambienceScene);
  const unlock = (event: Event) => {
    if (event.isTrusted) unlockCampaignAudio();
  };
  document.addEventListener('pointerup', unlock, true);
  document.addEventListener('keydown', unlock, true);
  document.addEventListener('click', unlock, true);
  document.addEventListener('visibilitychange', syncGraph);
  window.addEventListener('pagehide', closeAudio);
  window.addEventListener('storage', syncAudioPreferences);
  const unsubscribe = subscribeToAudioPreferences(syncGraph);
  return () => {
    document.removeEventListener('pointerup', unlock, true);
    document.removeEventListener('keydown', unlock, true);
    document.removeEventListener('click', unlock, true);
    document.removeEventListener('visibilitychange', syncGraph);
    window.removeEventListener('pagehide', closeAudio);
    window.removeEventListener('storage', syncAudioPreferences);
    unsubscribe();
    setCampaignAmbience(false);
    closeAudio();
  };
}

export function playCampaignSound(cue: CampaignSound) {
  const current = graph;
  if (!current || !outputAllowed() || getAudioPreferences().effects === 0) {
    return;
  }
  if (current.context.state !== 'running') {
    if (resuming === current.context) pending = cue;
    return;
  }
  if (
    effect &&
    (effect.cue === cue || cue === 'selection' || cue === 'navigation')
  ) {
    return;
  }
  effect?.dispose();

  const { context, effects } = current;
  const score = campaignCues[cue];
  const voices = score.pitches.map((pitch, index) => {
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    const start = context.currentTime + 0.008 + index * score.spacing;
    const end = start + score.span;

    oscillator.type = score.wave;
    oscillator.frequency.value = pitch;
    envelope.gain.setValueAtTime(0, start);
    envelope.gain.linearRampToValueAtTime(0.24, start + 0.025);
    envelope.gain.exponentialRampToValueAtTime(0.001, end);
    oscillator.connect(envelope).connect(effects);
    oscillator.start(start);
    oscillator.stop(end);
    return { oscillator, envelope };
  });

  function dispose() {
    for (const { oscillator, envelope } of voices) {
      oscillator.stop();
      oscillator.disconnect();
      envelope.disconnect();
    }
  }

  const presentation = { cue, dispose };
  effect = presentation;
  voices.at(-1)?.oscillator.addEventListener(
    'ended',
    () => {
      if (effect !== presentation) return;
      dispose();
      effect = undefined;
    },
    { once: true },
  );
}
