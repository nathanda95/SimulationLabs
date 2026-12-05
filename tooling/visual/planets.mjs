/* global document, window */
import { Buffer } from 'node:buffer';
import { log } from 'node:console';
import { argv } from 'node:process';
import { URL } from 'node:url';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { renderPlanet } from './planet-renderer.mjs';

const worlds = [
  {
    id: 'world-01',
    type: 'cells',
    colors: ['15264b', '34759d', 'a4eee4'],
    air: '82dfff',
    seed: 1369,
    radius: 0.397,
    axis: 0.16,
    spin: 0.4,
    sun: [-0.62, -0.45, 0.64],
    haze: 0.71,
    airFalloff: 22,
    relief: 0.39,
  },
  {
    id: 'world-02',
    type: 'bands',
    colors: ['66343f', 'bf7953', 'ffe4b6'],
    air: 'f4b77a',
    seed: 7672,
    radius: 0.276,
    axis: 0.19,
    spin: 0,
    sun: [-0.71, -0.48, 0.52],
    haze: 0.66,
    airFalloff: 21,
    relief: 0.12,
    flatten: 0.89,
    ring: {
      tilt: 0.39,
      open: 0.46,
      inner: 1.18,
      outer: 1.79,
      gap: 0.61,
      opacity: 1.1,
    },
  },
  {
    id: 'world-03',
    type: 'veins',
    colors: ['322136', '9e4c69', 'eab38d'],
    air: 'f194ad',
    seed: 3468,
    radius: 0.388,
    axis: -0.18,
    spin: -0.57,
    sun: [-0.67, -0.55, 0.5],
    haze: 0.58,
    airFalloff: 24,
    relief: 1.45,
    flatten: 0.96,
  },
  {
    id: 'world-04',
    type: 'network',
    colors: ['27224b', '6962a6', 'c5d8ff'],
    air: 'b6a2ff',
    seed: 5344,
    radius: 0.392,
    axis: 0.28,
    spin: 0.43,
    sun: [-0.46, -0.67, 0.58],
    haze: 0.78,
    airFalloff: 17,
    relief: 0.48,
    aurora: true,
  },
  {
    id: 'world-05',
    type: 'facets',
    edge: 'faceted',
    colors: ['652f42', 'c26349', 'ffdb9c'],
    air: 'ffa06c',
    seed: 2590,
    radius: 0.382,
    axis: -0.3,
    spin: -0.47,
    sun: [-0.66, -0.49, 0.57],
    haze: 0.54,
    airFalloff: 28,
    relief: 0.62,
    flatten: 0.94,
  },
  {
    id: 'world-06',
    type: 'blocks',
    colors: ['173e43', '4f9a89', 'dcebaf'],
    air: '97e1bd',
    seed: 9602,
    radius: 0.34,
    axis: 0.24,
    spin: 0.31,
    sun: [-0.53, -0.57, 0.63],
    haze: 0.51,
    airFalloff: 26,
    relief: 0.8,
    flatten: 0.97,
    center: [-0.19, 0.09],
    moons: [
      [1.34, -0.79, 0.22],
      [1.5, -0.41, 0.087],
    ],
  },
  {
    id: 'world-07',
    type: 'channels',
    colors: ['283e50', '688d9b', 'c4b998'],
    air: '9dcbe2',
    seed: 4329,
    radius: 0.393,
    axis: -0.33,
    spin: -0.53,
    sun: [-0.52, -0.58, 0.63],
    haze: 0.52,
    airFalloff: 24,
    relief: 1.15,
  },
  {
    id: 'world-08',
    type: 'forest',
    colors: ['1a3538', '458867', 'b7d591'],
    air: 'a7e6bc',
    seed: 828,
    radius: 0.392,
    axis: 0.33,
    spin: 1.15,
    sun: [-0.63, -0.47, 0.62],
    haze: 0.74,
    airFalloff: 18,
    relief: 1.05,
    clouds: 0.77,
  },
  {
    id: 'world-09',
    type: 'cities',
    colors: ['31283a', '855e66', 'fac98b'],
    air: 'eebcaa',
    seed: 9307,
    radius: 0.294,
    axis: -0.4,
    spin: 0.67,
    sun: [-0.74, -0.5, 0.45],
    haze: 0.6,
    airFalloff: 19,
    relief: 1.02,
    flatten: 0.96,
    ring: {
      tilt: -0.55,
      open: 0.25,
      inner: 1.26,
      outer: 1.71,
      gap: 0.38,
      opacity: 0.81,
    },
  },
  {
    id: 'world-10',
    type: 'ocean',
    colors: ['172d60', '258dac', 'a1f5ee'],
    air: '7cdef8',
    seed: 5749,
    radius: 0.398,
    axis: -0.26,
    spin: 0.62,
    sun: [-0.67, -0.42, 0.61],
    haze: 0.85,
    airFalloff: 18,
    relief: 0.24,
    clouds: 0.88,
  },
  {
    id: 'world-11',
    type: 'ridges',
    edge: 'ridge',
    colors: ['424455', '9590a2', 'f2eee3'],
    air: 'bbcced',
    seed: 25991,
    radius: 0.329,
    axis: 0.28,
    spin: -0.39,
    sun: [-0.73, -0.48, 0.48],
    haze: 0.4,
    airFalloff: 29,
    relief: 1.74,
    flatten: 0.97,
    center: [0.2, 0.08],
    moons: [[-1.28, -0.85, 0.29]],
  },
  {
    id: 'world-12',
    type: 'biomes',
    colors: ['2f3d54', '937c58', 'dbd09a'],
    air: 'b9b8fa',
    seed: 24302,
    radius: 0.398,
    axis: -0.21,
    spin: 1.1,
    sun: [-0.56, -0.51, 0.65],
    haze: 0.7,
    airFalloff: 20,
    relief: 1.1,
    clouds: 0.53,
    aurora: true,
  },
];

const artDirectory = new URL(
  '../../apps/web/public/visual/planets/',
  import.meta.url,
);
const reviewDirectory = new URL('../../docs/recette/vis-001/', import.meta.url);
await Promise.all([
  mkdir(artDirectory, { recursive: true }),
  mkdir(reviewDirectory, { recursive: true }),
]);
const requested = argv.slice(2);
const selected = requested.length
  ? worlds.filter(({ id }) => requested.includes(id))
  : worlds;
if (requested.some((id) => !selected.some((world) => world.id === id))) {
  throw new Error('Unknown world ID');
}

const browser = await chromium.launch();

try {
  const page = await browser.newPage();
  await page.addScriptTag({
    content: 'window.renderPlanet = ' + renderPlanet.toString(),
  });
  for (const world of selected) {
    const images = await page.evaluate((world) => {
      function resize(source, size) {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = size;
        const ctx = canvas.getContext('2d');
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(source, 0, 0, size, size);
        return canvas;
      }

      function webp(canvas, quality, budget) {
        let data;
        do {
          data = canvas.toDataURL('image/webp', quality);
          quality -= 0.04;
        } while (data.length * 0.75 > budget && quality >= 0.5);
        if (
          !data.startsWith('data:image/webp,') &&
          !data.startsWith('data:image/webp;')
        ) {
          throw new Error('Chromium did not encode WebP');
        }
        if (data.length * 0.75 > budget)
          throw new Error('WebP exceeds its delivery budget');
        return data;
      }

      const render = (size, angle, background = false) =>
        window.renderPlanet({ world, size, angle, background });
      const master = render(1200, 0);
      const thumb = webp(resize(master, 208), 0.84, 15000);
      const portrait = webp(resize(master, 640), 0.88, 125000);
      const review = webp(render(1200, 0, true), 0.96, 450000);

      const frameSize = 240;
      const frameCount = 48;
      const columns = 8;
      const sheet = document.createElement('canvas');
      sheet.width = frameSize * columns;
      sheet.height = frameSize * Math.ceil(frameCount / columns);
      const ctx = sheet.getContext('2d');
      ctx.imageSmoothingQuality = 'high';
      for (let i = 0; i < frameCount; i++) {
        const angle = 0.43 * Math.sin((i / frameCount) * Math.PI * 2);
        ctx.drawImage(
          render(312, angle),
          (i % columns) * frameSize,
          Math.floor(i / columns) * frameSize,
          frameSize,
          frameSize,
        );
      }

      return { thumb, portrait, atlas: webp(sheet, 0.81, 575000), review };
    }, world);

    await Promise.all(
      Object.entries(images).map(([name, data]) =>
        writeFile(
          new URL(
            world.id + '-' + name + '.webp',
            name === 'review' ? reviewDirectory : artDirectory,
          ),
          Buffer.from(data.split(',')[1], 'base64'),
        ),
      ),
    );
    log(world.id);
  }
} finally {
  await browser.close();
}
