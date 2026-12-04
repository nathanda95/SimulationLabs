import { museumMeasurementKey } from '@simulation-academy/domain';
import { z } from 'zod';

export const measurementsSchema = z
  .array(
    z.strictObject({
      kind: z.enum(['parameter', 'metric']),
      name: z.string().trim().min(1).max(64),
      unit: z.string().trim().max(24),
      value: z.number(),
    }),
  )
  .max(16)
  .refine(
    (measurements) =>
      new Set(measurements.map(museumMeasurementKey)).size ===
      measurements.length,
    'Chaque paramètre ou mesure doit avoir un nom unique.',
  );

export function readMeasurements(metadata: Record<string, unknown>) {
  const values = measurementsSchema.safeParse(metadata.measurements);
  return values.success ? values.data : [];
}
