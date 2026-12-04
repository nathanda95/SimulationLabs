import { useEffect, useState } from 'react';
import { SimulationPlayer } from '../simulations/player';
import type { MuseumArtifact } from '@simulation-academy/domain';

export function MuseumBuildPicker({
  onChange,
}: {
  onChange: (artifact: MuseumArtifact | null | undefined) => void;
}) {
  const [projects, setProjects] = useState<{ id: string }[]>([]);
  const [project, setProject] = useState('');
  const [versions, setVersions] = useState<MuseumArtifact[]>([]);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    void fetch('/api/simulations', { signal: controller.signal })
      .then(async (response) => {
        if (response.ok) setProjects(await response.json());
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!project || project === 'none') return;
    const controller = new AbortController();
    void fetch(`/api/simulations/${project}`, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error();
        const data = await response.json();
        if (!controller.signal.aborted)
          setVersions(
            data.versions.map(({ commit, digest }: MuseumArtifact) => ({
              id: project,
              commit,
              digest,
            })),
          );
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [project]);

  if (!projects.length) return null;
  const selectingBuild = project !== '' && project !== 'none';
  return (
    <>
      <label>
        Build de simulation
        <select
          value={project}
          onChange={(event) => {
            const value = event.currentTarget.value;
            setVersions([]);
            setFailed(false);
            setProject(value);
            onChange(value === 'none' ? null : undefined);
          }}
        >
          <option value="">Aucun changement</option>
          <option value="none">Sans build</option>
          {projects.map(({ id }) => (
            <option key={id}>{id}</option>
          ))}
        </select>
      </label>
      {selectingBuild && (
        <label>
          Version du build
          <select
            required
            defaultValue=""
            key={project}
            onChange={(event) =>
              onChange(
                versions.find(
                  ({ commit }) => commit === event.currentTarget.value,
                ),
              )
            }
          >
            <option value="" disabled>
              Choisir une version
            </option>
            {versions.map(({ commit }) => (
              <option key={commit} value={commit}>
                {commit.slice(0, 12)}
              </option>
            ))}
          </select>
        </label>
      )}
      {failed && <p role="alert">Versions indisponibles.</p>}
    </>
  );
}

export function MuseumBuild({ artifact }: { artifact: MuseumArtifact }) {
  return (
    <SimulationPlayer
      title="Simulation de cette version"
      resolve={async () => artifact}
    />
  );
}
