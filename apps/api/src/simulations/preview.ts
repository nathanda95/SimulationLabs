const maxHtmlBytes = 2 * 1024 * 1024;

export async function renderCaptureFrame(
  stream: AsyncIterable<Buffer>,
  parentOrigin: string,
) {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of stream) {
    size += chunk.length;
    if (size > maxHtmlBytes) return undefined;
    chunks.push(chunk);
  }
  const contents = Buffer.concat(chunks).toString('utf8');
  const bridge = `<script>
(() => {
  const parentOrigin = ${JSON.stringify(parentOrigin)};
  const original = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function(kind, options) {
    if (kind === 'webgl' || kind === 'webgl2' || kind === 'experimental-webgl')
      return original.call(this, kind, {...options, preserveDrawingBuffer: true});
    return original.call(this, kind, options);
  };
  window.addEventListener('message', async (event) => {
    if (event.source !== window.parent || event.origin !== parentOrigin ||
        event.data?.type !== 'sa:capture-request') return;
    const {nonce} = event.data;
    if (typeof nonce !== 'string' || !/^[a-f0-9-]{36}$/.test(nonce)) return;
    await new Promise(resolve => setTimeout(resolve, 750));
    const canvas = Array.from(document.querySelectorAll('canvas'))
      .sort((a, b) => b.width * b.height - a.width * a.height)[0];
    let image;
    if (canvas?.width && canvas.height) {
      try {
        const output = document.createElement('canvas');
        const ratio = Math.min(320 / canvas.width, 240 / canvas.height, 1);
        output.width = Math.max(1, Math.round(canvas.width * ratio));
        output.height = Math.max(1, Math.round(canvas.height * ratio));
        const context = output.getContext('2d');
        context.drawImage(canvas, 0, 0, output.width, output.height);
        const pixels = context.getImageData(0, 0, output.width, output.height).data;
        if (pixels.some((value, index) => value !== pixels[index % 4])) {
          const value = output.toDataURL('image/png').split(',')[1];
          if (value.length <= 87380) image = value;
        }
      } catch {
        // The build may use a canvas that cannot be read.
      }
    }
    window.parent.postMessage({type: 'sa:capture-result', nonce, image}, parentOrigin);
  });
})();
</script>`;
  const doctype = /^\s*<!doctype[^>]*>/i.exec(contents)?.[0] ?? '';
  return doctype + bridge + contents.slice(doctype.length);
}
