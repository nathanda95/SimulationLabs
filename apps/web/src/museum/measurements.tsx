import { Button } from '@simulation-academy/ui';
import type { MuseumMeasurement } from '@simulation-academy/domain';

export type MeasurementField = Omit<MuseumMeasurement, 'value'> & {
  id: string;
  value: string;
};

export function MeasurementFields({
  rows,
  onChange,
}: {
  rows: MeasurementField[];
  onChange: (rows: MeasurementField[]) => void;
}) {
  function edit(id: string, patch: Partial<MeasurementField>) {
    onChange(rows.map((row) => (row.id === id ? { ...row, ...patch } : row)));
  }

  return (
    <details className="museum-measurements">
      <summary>Paramètres et mesures</summary>
      {rows.map(({ id, kind, name, unit, value }, index) => (
        <fieldset key={id}>
          <legend>Donnée {index + 1}</legend>
          <label>
            Type de donnée
            <select
              value={kind}
              onChange={(event) =>
                edit(id, {
                  kind:
                    event.currentTarget.value === 'parameter'
                      ? 'parameter'
                      : 'metric',
                })
              }
            >
              <option value="parameter">Paramètre</option>
              <option value="metric">Mesure</option>
            </select>
          </label>
          <label>
            Nom
            <input
              maxLength={64}
              value={name}
              onChange={(event) =>
                edit(id, { name: event.currentTarget.value })
              }
            />
          </label>
          <label>
            Valeur
            <input
              type="number"
              step="any"
              value={value}
              onChange={(event) =>
                edit(id, { value: event.currentTarget.value })
              }
            />
          </label>
          <label>
            Unité
            <input
              maxLength={24}
              value={unit}
              onChange={(event) =>
                edit(id, { unit: event.currentTarget.value })
              }
            />
          </label>
          <Button
            type="button"
            onClick={() => onChange(rows.filter((row) => row.id !== id))}
          >
            Retirer cette donnée
          </Button>
        </fieldset>
      ))}
      <Button
        type="button"
        disabled={rows.length >= 16}
        onClick={() =>
          onChange([
            ...rows,
            {
              id: crypto.randomUUID(),
              kind: 'parameter',
              name: '',
              unit: '',
              value: '',
            },
          ])
        }
      >
        Ajouter une donnée
      </Button>
    </details>
  );
}
