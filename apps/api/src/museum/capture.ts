import { z } from 'zod';

const pngHeader = Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex');

export const museumCaptureSchema = z
  .string()
  .max(87380)
  .regex(/^[A-Za-z0-9+/]+={0,2}$/)
  .refine((value) => {
    const png = Buffer.from(value, 'base64');
    return (
      png.length >= 45 &&
      png.toString('base64') === value &&
      png.subarray(0, pngHeader.length).equals(pngHeader) &&
      png.readUInt32BE(16) > 0 &&
      png.readUInt32BE(16) <= 320 &&
      png.readUInt32BE(20) > 0 &&
      png.readUInt32BE(20) <= 240
    );
  });

export function readMuseumCapture(
  metadata: Record<string, unknown> | undefined,
) {
  const result = museumCaptureSchema.safeParse(metadata?.capture);
  return result.success ? result.data : undefined;
}
