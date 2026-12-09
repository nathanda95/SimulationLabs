import { readPreference, savePreference } from '../settings/local-preferences';

export type AudioPreferences = {
  enabled: boolean;
  muted: boolean;
  ambience: boolean;
  master: number;
  effects: number;
  atmosphere: number;
};

const key = 'simulation-academy:audio';
const defaults: AudioPreferences = {
  enabled: false,
  muted: false,
  ambience: false,
  master: 60,
  effects: 60,
  atmosphere: 25,
};

function volume(value: unknown, fallback: number) {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.max(0, Math.min(100, Math.round(value)))
    : fallback;
}

function parse(raw: string | null): AudioPreferences {
  try {
    const value = JSON.parse(raw ?? 'null') as Partial<AudioPreferences> | null;
    return {
      enabled: value?.enabled === true,
      muted: value?.muted === true,
      ambience: value?.ambience === true,
      master: volume(value?.master, defaults.master),
      effects: volume(value?.effects, defaults.effects),
      atmosphere: volume(value?.atmosphere, defaults.atmosphere),
    };
  } catch {
    return defaults;
  }
}

let preferences = parse(readPreference(key));
const listeners = new Set<() => void>();

export function getAudioPreferences() {
  return preferences;
}

export function subscribeToAudioPreferences(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function publish(next: AudioPreferences) {
  preferences = next;
  for (const listener of listeners) listener();
}

export function updateAudioPreferences(patch: Partial<AudioPreferences>) {
  const serialized = JSON.stringify({ ...preferences, ...patch });
  savePreference(key, serialized);
  publish(parse(serialized));
}

export function syncAudioPreferences(event: StorageEvent) {
  if (event.key === key || event.key === null) publish(parse(event.newValue));
}
