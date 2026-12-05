/* global document */
import { Buffer } from 'node:buffer';
import { log } from 'node:console';
import { URL } from 'node:url';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const worlds = [
  {
    id: 'world-01',
    type: 'cells',
    colors: ['101f50', '276994', '82f5ed'],
    glow: '80e8ff',
    seed: 11,
  },
  {
    id: 'world-02',
    type: 'bands',
    colors: ['6c3549', 'd7834a', 'ffe0a2'],
    glow: 'ffc27a',
    seed: 21,
    ring: 0.3,
  },
  {
    id: 'world-03',
    type: 'veins',
    colors: ['362044', 'b63772', 'f7bb8b'],
    glow: 'f582b8',
    seed: 31,
  },
  {
    id: 'world-04',
    type: 'network',
    colors: ['161640', '5c46b0', 'b4edff'],
    glow: '9c87ff',
    seed: 41,
  },
  {
    id: 'world-05',
    type: 'facets',
    colors: ['462241', 'bd4241', 'ffd06d'],
    glow: 'ff986b',
    seed: 51,
  },
  {
    id: 'world-06',
    type: 'blocks',
    colors: ['15363b', '369a88', 'e3e3a9'],
    glow: 'a6eed9',
    seed: 61,
    moon: true,
  },
  {
    id: 'world-07',
    type: 'channels',
    colors: ['1b3353', '5188ac', 'ecdbb9'],
    glow: '81c0ed',
    seed: 71,
  },
  {
    id: 'world-08',
    type: 'forest',
    colors: ['172d2a', '3b825c', 'c5d886'],
    glow: 'aadca5',
    seed: 81,
    clouds: 0.55,
  },
  {
    id: 'world-09',
    type: 'cities',
    colors: ['2c282c', '795a5a', 'ffde9e'],
    glow: 'ffcda2',
    seed: 91,
    ring: -0.37,
  },
  {
    id: 'world-10',
    type: 'ocean',
    colors: ['11224a', '126c94', '89fff0'],
    glow: '75e8ff',
    seed: 101,
    clouds: 0.85,
  },
  {
    id: 'world-11',
    type: 'ridges',
    colors: ['333549', '806f83', 'fff3df'],
    glow: 'e0d9fa',
    seed: 111,
    moon: true,
  },
  {
    id: 'world-12',
    type: 'biomes',
    colors: ['262641', '906553', 'e7d29f'],
    glow: 'c1aff3',
    seed: 121,
    clouds: 0.38,
  },
];

const output = new URL(
  '../../apps/web/public/visual/planets/',
  import.meta.url,
);
await mkdir(output, { recursive: true });
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  for (const world of worlds) {
    const images = await page.evaluate((world) => {
      const color = (hex) => hex.match(/../g).map((part) => parseInt(part, 16));
      const [dark, mid, light] = world.colors.map(color);
      const glow = color(world.glow);
      const clamp = (x) => Math.min(1, Math.max(0, x));
      const fract = (x) => x - Math.floor(x);
      const mix = (a, b, weight) => a.map((v, i) => v + (b[i] - v) * weight);
      const hash = (x, y, z) =>
        fract(
          Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + world.seed) * 43758.5453,
        );
      const fade = (x) => x * x * (3 - 2 * x);
      const lerp = (a, b, t) => a + (b - a) * t;
      function noise(x, y, z) {
        const a = Math.floor(x);
        const b = Math.floor(y);
        const c = Math.floor(z);
        const u = fade(fract(x));
        const v = fade(fract(y));
        const w = fade(fract(z));
        const plane = (k) =>
          lerp(
            lerp(hash(a, b, k), hash(a + 1, b, k), u),
            lerp(hash(a, b + 1, k), hash(a + 1, b + 1, k), u),
            v,
          );
        return lerp(plane(c), plane(c + 1), w);
      }
      function terrain(x, y, z) {
        const sample = (scale) => noise(x * scale, y * scale, z * scale);
        return (
          0.58 * sample(3) +
          0.26 * sample(8) +
          0.11 * sample(21) +
          0.05 * sample(63)
        );
      }
      function material(x, y, z, longitude, latitude) {
        const t = terrain(x, y, z);
        const grain = noise(x * 105, y * 105, z * 105);
        const u = (longitude / (2 * Math.PI) + 1) * 44;
        const v = (latitude / Math.PI + 0.5) * 24;
        const cell = hash(Math.floor(u), Math.floor(v), 4);
        const seam = Math.min(fract(u), fract(v));
        const wave = (value) => 0.5 + 0.5 * Math.sin(value);
        let value = t;
        let emission = 0;
        let tint;
        switch (world.type) {
          case 'cells':
            value = t * 0.65 + cell * 0.28;
            emission = cell > 0.84 && seam > 0.13 ? 0.54 : 0;
            break;
          case 'bands':
            value = 0.18 + 0.58 * wave(y * 33 + t * 8) + 0.22 * t;
            break;
          case 'veins':
            value = t * 0.7 + 0.25 * wave(t * 41);
            emission =
              Math.max(0, 0.85 - Math.abs(wave(t * 29) - 0.97) * 17) * 0.42;
            break;
          case 'network':
            value = t * 0.8;
            emission =
              seam < 0.038 && t > 0.42
                ? 0.55
                : cell > 0.92 && seam < 0.2
                  ? 0.76
                  : 0;
            break;
          case 'facets':
            value =
              Math.floor((fract(u / 4) + fract(v / 3) + t) * 3) / 7 + t * 0.25;
            emission =
              Math.abs(fract(u / 4) + fract(v / 3) - 1) < 0.024 ? 0.32 : 0;
            break;
          case 'blocks':
            value =
              0.2 +
              t * 0.45 +
              Math.floor(cell * 5) * 0.1 -
              (seam < 0.08 ? 0.25 : 0);
            break;
          case 'channels':
            value = wave(y * 27 + t * 3) * 0.44 + t * 0.52;
            tint = value < 0.36 ? [21, 61, 93] : undefined;
            emission = value > 0.58 && seam < 0.07 ? 0.38 : 0;
            break;
          case 'forest':
            value = t > 0.44 ? 0.45 + t * 0.48 : t * 0.48;
            tint = t < 0.44 ? [15, 54, 72] : undefined;
            break;
          case 'cities':
            value = t * 0.82;
            emission =
              t > 0.42 && cell > 0.63 && seam > 0.19 ? (cell - 0.46) * 0.9 : 0;
            break;
          case 'ocean':
            value = t * 0.58 + wave(t * 31 + y * 17) * 0.14;
            emission = t > 0.58 ? (t - 0.58) * 1.9 : 0;
            break;
          case 'ridges':
            value =
              0.15 +
              0.62 * Math.pow(1 - Math.abs(2 * wave(t * 28) - 1), 3) +
              0.15 * t;
            break;
          case 'biomes':
            value = 0.37 + t * 0.43;
            tint =
              t < 0.39
                ? [27, 47, 92]
                : Math.abs(y) > 0.77
                  ? [199, 205, 217]
                  : t > 0.58
                    ? [75, 122, 91]
                    : t > 0.48
                      ? [165, 104, 73]
                      : undefined;
            break;
        }
        value = clamp(value + (grain - 0.5) * 0.18);
        return {
          pigment:
            tint ??
            (value < 0.5
              ? mix(dark, mid, value * 2)
              : mix(mid, light, value * 2 - 1)),
          emission,
        };
      }
      function draw(size, angle) {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = size;
        const ctx = canvas.getContext('2d');
        const image = ctx.createImageData(size, size);
        const radius = (world.ring ? 0.28 : world.moon ? 0.32 : 0.37) * size;
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        const tilt = world.ring ?? 0;
        for (let row = 0; row < size; row++) {
          for (let column = 0; column < size; column++) {
            const x = (column + 0.5 - size / 2) / radius;
            const y = (row + 0.5 - size / 2) / radius;
            const r = Math.hypot(x, y);
            const ringY = (y - tilt * x) / 0.34;
            const ringR = Math.hypot(x, ringY);
            let rgb = glow;
            let alpha = 0;
            if (tilt && ringR > 1.18 && ringR < 1.68 && (r > 1 || ringY > 0)) {
              const dust = 0.5 + 0.5 * Math.sin(ringR * 101 + world.seed);
              rgb = mix(mid, light, dust * 0.8);
              alpha = (0.25 + 0.55 * dust) * (x < 0 ? 1 : 0.69);
            } else if (r <= 1) {
              const z = Math.sqrt(1 - r * r);
              const tx = x * cos + z * sin;
              const tz = z * cos - x * sin;
              const { pigment, emission } = material(
                tx,
                y,
                tz,
                Math.atan2(tx, tz),
                Math.asin(y),
              );
              const illumination = clamp(-0.57 * x - 0.48 * y + 0.66 * z);
              const day = 0.045 + 0.96 * Math.pow(illumination, 0.78);
              const rim = (1 - z) ** 2.7 * (0.14 + 0.57 * illumination);
              const cloud = world.clouds
                ? clamp((noise(tx * 7, y * 18, tz * 7) - 0.56) * 4) *
                  world.clouds
                : 0;
              const base = mix(pigment, [204, 221, 234], cloud);
              rgb = base.map(
                (value, i) =>
                  value * day + glow[i] * (rim + emission * (0.7 + 0.3 * day)),
              );
              alpha = clamp((1 - r) * radius + 0.5);
            } else if (r < 1.24) {
              alpha = Math.exp((1 - r) * 18) * clamp(0.23 - 0.1 * x - 0.09 * y);
            }
            if (world.moon) {
              const moonX = (x - 1.15) / 0.19;
              const moonY = (y + 0.77) / 0.19;
              const moonR = Math.hypot(moonX, moonY);
              if (moonR < 1) {
                const sun = clamp(
                  -moonX * 0.56 -
                    moonY * 0.45 +
                    Math.sqrt(1 - moonR ** 2) * 0.65,
                );
                rgb = mix(
                  [35, 40, 56],
                  light,
                  sun * (0.68 + noise(moonX * 4, moonY * 4, 2) * 0.32),
                );
                alpha = clamp((1 - moonR) * radius * 0.19 + 0.5);
              }
            }
            const i = (row * size + column) * 4;
            image.data.set([...rgb, alpha * 255], i);
          }
        }
        ctx.putImageData(image, 0, 0);
        return canvas;
      }
      const thumb = draw(144, 0).toDataURL('image/webp', 0.86);
      const portrait = draw(360, 0).toDataURL('image/webp', 0.9);
      const frameSize = 192;
      const frameCount = 72;
      const columns = 8;
      const atlas = document.createElement('canvas');
      atlas.width = frameSize * columns;
      atlas.height = frameSize * Math.ceil(frameCount / columns);
      const ctx = atlas.getContext('2d');
      for (let i = 0; i < frameCount; i++) {
        ctx.drawImage(
          draw(frameSize, (i / frameCount) * Math.PI * 2),
          (i % columns) * frameSize,
          Math.floor(i / columns) * frameSize,
        );
      }
      return { thumb, portrait, atlas: atlas.toDataURL('image/webp', 0.79) };
    }, world);
    const { id } = world;
    await Promise.all(
      Object.entries(images).map(([name, data]) =>
        writeFile(
          new URL(id + '-' + name + '.webp', output),
          Buffer.from(data.split(',')[1], 'base64'),
        ),
      ),
    );
    log(id);
  }
} finally {
  await browser.close();
}
