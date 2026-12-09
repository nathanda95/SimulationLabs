import { useId, useSyncExternalStore } from 'react';
import { Button, Card } from '@simulation-academy/ui';
import {
  getAudioPreferences,
  subscribeToAudioPreferences,
  updateAudioPreferences,
} from '../audio/audio-preferences';
import {
  playCampaignSound,
  unlockCampaignAudio,
} from '../audio/campaign-audio';
import './audio-settings.css';

const volumeControls = [
  { key: 'master', label: 'Volume général' },
  { key: 'effects', label: 'Volume des effets' },
  { key: 'atmosphere', label: 'Volume de l’ambiance' },
] as const;

export function AudioSettings() {
  const title = useId();
  const preferences = useSyncExternalStore(
    subscribeToAudioPreferences,
    getAudioPreferences,
  );
  const supported = typeof AudioContext !== 'undefined';

  return (
    <Card className="audio-settings" role="region" aria-labelledby={title}>
      <h2 id={title}>Son de la campagne</h2>
      <label className="audio-option">
        <input
          type="checkbox"
          checked={preferences.enabled}
          onChange={({ currentTarget }) => {
            updateAudioPreferences({ enabled: currentTarget.checked });
            if (currentTarget.checked) unlockCampaignAudio();
          }}
          disabled={!supported}
        />
        Activer le son
      </label>
      <label className="audio-option">
        <input
          type="checkbox"
          checked={preferences.muted}
          onChange={({ currentTarget }) => {
            updateAudioPreferences({ muted: currentTarget.checked });
            if (!currentTarget.checked) unlockCampaignAudio();
          }}
          disabled={!supported}
        />
        Mode silencieux
      </label>
      <label className="audio-option">
        <input
          type="checkbox"
          checked={preferences.ambience}
          onChange={({ currentTarget }) =>
            updateAudioPreferences({ ambience: currentTarget.checked })
          }
          disabled={!supported}
        />
        Ambiance sur les cartes
      </label>
      <div className="audio-volumes">
        {volumeControls.map(({ key, label }) => (
          <label key={key} className="audio-volume">
            <span>{label}</span>
            <span aria-hidden="true">{preferences[key]} %</span>
            <input
              type="range"
              min={0}
              max={100}
              value={preferences[key]}
              aria-label={label}
              aria-valuetext={`${preferences[key]} %`}
              disabled={!supported}
              onChange={({ currentTarget }) =>
                updateAudioPreferences({
                  [key]: currentTarget.valueAsNumber,
                })
              }
            />
          </label>
        ))}
      </div>
      {supported ? (
        <Button
          onClick={() => {
            unlockCampaignAudio();
            playCampaignSound('navigation');
          }}
          disabled={
            !preferences.enabled ||
            preferences.muted ||
            preferences.master === 0 ||
            preferences.effects === 0
          }
        >
          Écouter un effet
        </Button>
      ) : (
        <p role="status">Le son est indisponible dans ce navigateur.</p>
      )}
    </Card>
  );
}
