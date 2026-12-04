import { useState } from 'react';
import { Card } from '@simulation-academy/ui';
import { museumMeasurementKey } from '@simulation-academy/domain';
import type {
  MuseumMeasurement,
  MuseumVersion,
} from '@simulation-academy/domain';
import { MuseumThumbnail } from './thumbnail';

const number = new Intl.NumberFormat('fr-FR', { maximumSignificantDigits: 9 });
const labels = { parameter: 'Paramètre', metric: 'Mesure' };

function display(measurement?: MuseumMeasurement) {
  return measurement
    ? `${number.format(measurement.value)} ${measurement.unit || '(sans unité)'}`
    : 'Donnée absente';
}

function compare(
  first?: MuseumMeasurement,
  second?: MuseumMeasurement,
  compatible = true,
) {
  if (!first || !second) return 'Donnée absente';
  if (!compatible) return 'Projets différents';
  if (first.unit !== second.unit) return 'Unités incompatibles';
  const difference = second.value - first.value;
  if (!Number.isFinite(difference)) return 'Écart hors plage';
  const sign = difference > 0 ? '+' : '';
  return `${sign}${number.format(difference)}${first.unit ? ` ${first.unit}` : ''}`;
}

function VersionPreview({ version }: { version: MuseumVersion }) {
  return (
    <div>
      <MuseumThumbnail kind={version.thumbnail} url={version.thumbnailUrl} />
      <h3>{version.title}</h3>
      <p>{version.description || 'Sans description'}</p>
      <p>{version.tags.length ? version.tags.join(', ') : 'Sans tag'}</p>
      {version.artifact && (
        <p>
          Build <code>{version.artifact.commit.slice(0, 12)}</code>
        </p>
      )}
    </div>
  );
}

export function MuseumComparison({ versions }: { versions: MuseumVersion[] }) {
  const [left, setLeft] = useState(versions.at(-1)!.id);
  const [right, setRight] = useState('');
  const baseline = versions.find(({ id }) => id === left) ?? versions.at(-1)!;
  const target = versions.find(({ id }) => id === right) ?? versions[0]!;
  const keys = new Map(
    (baseline.measurements ?? []).map((value) => [
      museumMeasurementKey(value),
      value,
    ]),
  );
  const targetKeys = new Map(
    (target.measurements ?? []).map((value) => [
      museumMeasurementKey(value),
      value,
    ]),
  );
  const allKeys = new Set([...keys.keys(), ...targetKeys.keys()]);
  const sameProject = baseline.artifact?.id === target.artifact?.id;
  function choices() {
    return versions.map(({ id, sequence }) => (
      <option key={id} value={id}>
        Version {sequence}
      </option>
    ));
  }

  return (
    <Card className="museum-editor museum-comparison">
      <details>
        <summary>Comparer des versions</summary>
        <div className="museum-comparison-columns">
          <div>
            <label>
              Version de référence
              <select
                value={baseline.id}
                onChange={(event) => setLeft(event.currentTarget.value)}
              >
                {choices()}
              </select>
            </label>
            <VersionPreview version={baseline} />
          </div>
          <div>
            <label>
              Version comparée
              <select
                value={target.id}
                onChange={(event) => setRight(event.currentTarget.value)}
              >
                {choices()}
              </select>
            </label>
            <VersionPreview version={target} />
          </div>
        </div>
        {baseline.id === target.id ? (
          <p>Choisis deux versions différentes.</p>
        ) : allKeys.size === 0 ? (
          <p>Aucun paramètre ni mesure enregistré pour ces versions.</p>
        ) : (
          <div
            className="museum-comparison-table"
            role="region"
            aria-label="Comparaison des données"
            tabIndex={0}
          >
            <table>
              <caption>
                Écarts de la version comparée par rapport à la référence
              </caption>
              <thead>
                <tr>
                  <th scope="col">Donnée</th>
                  <th scope="col">Référence</th>
                  <th scope="col">Comparée</th>
                  <th scope="col">Écart</th>
                </tr>
              </thead>
              <tbody>
                {[...allKeys].map((key) => {
                  const before = keys.get(key);
                  const after = targetKeys.get(key);
                  const { kind, name } = before ?? after!;
                  return (
                    <tr key={key}>
                      <th scope="row">
                        {labels[kind]} · {name}
                      </th>
                      <td>{display(before)}</td>
                      <td>{display(after)}</td>
                      <td>{compare(before, after, sameProject)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </details>
    </Card>
  );
}
