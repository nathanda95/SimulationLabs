import { useEffect, useState } from 'react';
import { Button } from '@simulation-academy/ui';
import type { WorkshopSimulations } from '@simulation-academy/domain';
import { SimulationBuildHistory } from '../simulations/build-history';
import { SimulationPlayer } from '../simulations/player';
import { OrbitSimulation } from './orbit-simulation';

const labels = {
  demo: 'Démo du cours',
  personal: 'Ma simulation',
  canvas: 'Démo Canvas',
};
type Selection = keyof typeof labels;

async function readSimulations(nodeId: string, signal: AbortSignal) {
  const response = await fetch(`/api/lab/${nodeId}/simulations`, { signal });
  if (!response.ok) throw new Error();
  return (await response.json()) as WorkshopSimulations;
}

export function WorkshopSimulationPanel({
  nodeId,
  canvas,
}: {
  nodeId: string;
  canvas: boolean;
}) {
  const [selection, setSelection] = useState<Selection>(
    canvas ? 'canvas' : 'demo',
  );
  const [sources, setSources] = useState<WorkshopSimulations | 'error'>();
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (selection === 'canvas') return;
    const controller = new AbortController();
    setSources(undefined);
    void readSimulations(nodeId, controller.signal)
      .then((value) => {
        if (!controller.signal.aborted) setSources(value);
      })
      .catch(() => {
        if (!controller.signal.aborted) setSources('error');
      });
    return () => controller.abort();
  }, [nodeId, selection, attempt]);

  const result =
    selection === 'canvas' || sources === 'error'
      ? undefined
      : sources?.[selection];
  return (
    <>
      <label className="workshop-simulation-source">
        Source de la simulation
        <select
          value={selection}
          onChange={(event) => {
            setSources(undefined);
            setSelection(event.currentTarget.value as Selection);
          }}
        >
          <option value="demo">{labels.demo}</option>
          <option value="personal">{labels.personal}</option>
          {canvas && <option value="canvas">{labels.canvas}</option>}
        </select>
      </label>
      {selection === 'canvas' ? (
        <OrbitSimulation />
      ) : (
        <>
          {!sources && <p role="status">Vérification du registre…</p>}
          {(sources === 'error' || result?.state === 'unavailable') && (
            <>
              <p role="alert">La version Web est momentanément indisponible.</p>
              <Button onClick={() => setAttempt((value) => value + 1)}>
                Réessayer la vérification
              </Button>
            </>
          )}
          {result?.state === 'native-only' && (
            <p>Ce projet dispose uniquement d’une cible native.</p>
          )}
          {result?.state === 'absent' && (
            <p>Aucune version Web disponible pour cette source.</p>
          )}
          {result?.state === 'available' && (
            <SimulationPlayer
              key={selection}
              title={labels[selection]}
              resolve={async (signal) => {
                const latest = (await readSimulations(nodeId, signal))[
                  selection
                ];
                if (latest.state !== 'available') throw new Error();
                return latest.artifact;
              }}
            />
          )}
        </>
      )}
      {selection === 'personal' && <SimulationBuildHistory nodeId={nodeId} />}
    </>
  );
}
