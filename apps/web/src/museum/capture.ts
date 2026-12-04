import type { MuseumArtifact } from '@simulation-academy/domain';

export async function captureMuseumPreview(artifact: MuseumArtifact) {
  const signal = AbortSignal.timeout(6000);
  try {
    const { id, commit, digest } = artifact;
    const prefix = `/bundles/${id}/${commit}/`;
    const params = new URLSearchParams({ digest });
    const result = await fetch(
      `/api/simulations/${id}/${commit}/launch?${params}`,
      { signal },
    );
    if (!result.ok) return;
    const { url } = await result.json();
    const target = new URL(url);
    if (
      target.origin === location.origin ||
      target.protocol !== location.protocol ||
      !target.pathname.startsWith(prefix)
    )
      return;
    target.searchParams.set('capture', '1');

    return await new Promise<string | undefined>((resolve) => {
      if (signal.aborted) {
        resolve(undefined);
        return;
      }
      const nonce = crypto.randomUUID();
      const frame = document.createElement('iframe');
      frame.title = 'Capture automatique de la simulation';
      frame.setAttribute('aria-hidden', 'true');
      frame.tabIndex = -1;
      frame.setAttribute('sandbox', 'allow-scripts allow-same-origin');
      frame.referrerPolicy = 'no-referrer';
      frame.className = 'museum-capture-frame';
      frame.src = target.href;

      function finish(image?: string) {
        signal.removeEventListener('abort', abort);
        window.removeEventListener('message', receive);
        frame.remove();
        resolve(image);
      }
      function abort() {
        finish();
      }
      function requestImage() {
        frame.contentWindow?.postMessage(
          { type: 'sa:capture-request', nonce },
          target.origin,
        );
      }
      function receive(event: MessageEvent) {
        if (
          event.origin !== target.origin ||
          event.source !== frame.contentWindow ||
          event.data?.type !== 'sa:capture-result' ||
          event.data.nonce !== nonce
        )
          return;
        const candidate = event.data.image;
        finish(
          typeof candidate === 'string' &&
            candidate.length <= 87380 &&
            /^iVBORw0KGgo[A-Za-z0-9+/]*={0,2}$/.test(candidate)
            ? candidate
            : undefined,
        );
      }

      signal.addEventListener('abort', abort, { once: true });
      window.addEventListener('message', receive);
      frame.addEventListener('load', requestImage, { once: true });
      document.body.append(frame);
    });
  } catch {
    return undefined;
  }
}
