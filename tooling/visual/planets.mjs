/* global document, Image */
import { Buffer } from 'node:buffer';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { argv } from 'node:process';
import { URL, pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';

const artDirectory = new URL(
  '../../apps/web/public/visual/planets/',
  import.meta.url,
);
const reviewDirectory = new URL('../../docs/recette/vis-001/', import.meta.url);
const source = argv[2] ? pathToFileURL(resolve(argv[2]) + '/') : null;
const worlds = Array.from(
  { length: 12 },
  (_, index) => 'world-' + String(index + 1).padStart(2, '0'),
);

const requested = argv.slice(3);
if (requested.some((id) => !worlds.includes(id))) {
  throw new Error('Unknown world ID');
}
const selected = requested.length ? requested : worlds;

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  for (const id of selected) {
    const masterName = id + '-review.webp';
    const original = source
      ? await readFile(new URL(id + '.png', source))
      : await readFile(new URL(masterName, reviewDirectory));

    const output = await page.evaluate(
      async ({ image, normalize }) => {
        const asset = new Image();
        asset.src =
          'data:image/' + (normalize ? 'png' : 'webp') + ';base64,' + image;
        await asset.decode();

        function canvas(size) {
          const surface = document.createElement('canvas');
          surface.width = surface.height = size;
          return surface;
        }

        function framedMaster() {
          const scratch = document.createElement('canvas');
          scratch.width = asset.naturalWidth;
          scratch.height = asset.naturalHeight;
          const sampling = scratch.getContext('2d', {
            willReadFrequently: true,
          });
          sampling.drawImage(asset, 0, 0);
          const { data } = sampling.getImageData(
            0,
            0,
            scratch.width,
            scratch.height,
          );
          let xMin = scratch.width;
          let yMin = scratch.height;
          let xMax = 0;
          let yMax = 0;
          let transparent = 0;
          for (let y = 0; y < scratch.height; y++) {
            for (let x = 0; x < scratch.width; x++) {
              const alpha = data[(y * scratch.width + x) * 4 + 3];
              if (alpha < 16) {
                transparent++;
                continue;
              }
              xMin = Math.min(xMin, x);
              xMax = Math.max(xMax, x);
              yMin = Math.min(yMin, y);
              yMax = Math.max(yMax, y);
            }
          }
          if (
            transparent < 0.06 * scratch.width * scratch.height ||
            xMax <= xMin ||
            yMax <= yMin
          ) {
            throw new Error(
              'Expected an isolated illustration on transparent alpha',
            );
          }
          const master = canvas(1024);
          const ctx = master.getContext('2d');
          const scale = 934 / Math.max(xMax - xMin, yMax - yMin);
          const left = 512 - (xMin + xMax) * 0.5 * scale;
          const top = 512 - (yMin + yMax) * 0.5 * scale;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(
            asset,
            left,
            top,
            scratch.width * scale,
            scratch.height * scale,
          );
          return master;
        }

        function webp(surface, quality, bytes) {
          let encodedBytes = 0;
          while (quality >= 0.44) {
            const result = surface.toDataURL('image/webp', quality);
            if (!result.startsWith('data:image/webp;'))
              throw new Error('WebP required');
            encodedBytes = result.split(',')[1].length * 0.75;
            if (encodedBytes <= bytes) return result;
            quality -= 0.04;
          }
          throw new Error(
            surface.width +
              'px image cannot fit ' +
              bytes +
              ' bytes (' +
              encodedBytes +
              ')',
          );
        }

        const encodedMaster = normalize
          ? webp(framedMaster(), 0.95, 550000)
          : null;
        const master = new Image();
        master.src = encodedMaster ?? asset.src;
        await master.decode();
        function derivative(size, quality, budget) {
          const target = canvas(size);
          const ctx = target.getContext('2d');
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(master, 0, 0, size, size);
          return webp(target, quality, budget);
        }

        return {
          thumb: derivative(208, 0.85, 17000),
          portrait: derivative(720, 0.86, 145000),
          mobile: derivative(384, 0.86, 62000),
          master: encodedMaster,
        };
      },
      { image: original.toString('base64'), normalize: Boolean(source) },
    );

    async function write(directory, name, data) {
      await writeFile(
        new URL(name, directory),
        Buffer.from(data.split(',')[1], 'base64'),
      );
    }

    if (output.master) await write(reviewDirectory, masterName, output.master);
    await write(artDirectory, id + '-thumb.webp', output.thumb);
    await write(artDirectory, id + '-portrait.webp', output.portrait);
    await write(artDirectory, id + '-mobile.webp', output.mobile);
  }
} finally {
  await browser.close();
}
