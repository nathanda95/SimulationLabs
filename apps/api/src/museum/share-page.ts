import { readFile } from 'node:fs/promises';

const escape = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (symbol) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      })[symbol]!,
  );

async function thumbnailData() {
  const assets = [
    new URL('./orbit-preview.png', import.meta.url),
    new URL('../../../web/src/museum/orbit-preview.png', import.meta.url),
  ];
  for (const asset of assets) {
    const data = await readFile(asset).catch(() => undefined);
    if (data) return `data:image/png;base64,${data.toString('base64')}`;
  }
}

export async function renderSharePage(
  title: string,
  hasOrbitPreview?: boolean,
  frame?: string,
  capture?: string,
) {
  const source = capture
    ? `data:image/png;base64,${capture}`
    : hasOrbitPreview === undefined
      ? undefined
      : await thumbnailData();
  const description = capture
    ? 'Capture de la simulation'
    : hasOrbitPreview
      ? 'Aperçu orbital de la pièce'
      : 'Illustration générique de la pièce';
  const heading = escape(title);
  return `<!doctype html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex, nofollow">
  <title>${heading}</title>
  <style>
    :root { color-scheme: dark; font-family: system-ui, sans-serif; background: #080d16; color: #f1f5f9; }
    body { margin: 0; }
    main { max-width: 76rem; margin: auto; padding: clamp(1rem, 4vw, 3rem); }
    h1 { overflow-wrap: anywhere; }
    img { display: block; max-width: 100%; max-height: 15rem; object-fit: contain; }
    iframe { display: block; width: 100%; aspect-ratio: 16 / 9; min-height: 15rem; margin-block-start: 1rem; border: 0; }
  </style>
</head>
<body><main>
  <h1>${heading}</h1>
  ${source ? `<img src="${source}" alt="${description}">` : ''}
  ${frame ? `<iframe title="Simulation partagée" src="${escape(frame)}" sandbox="allow-scripts" credentialless referrerpolicy="no-referrer" allowfullscreen></iframe>` : ''}
</main></body>
</html>`;
}
