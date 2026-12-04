import { useEffect, useRef, useState } from 'react';
import { Button } from '@simulation-academy/ui';
import type { MuseumArtifact } from '@simulation-academy/domain';
import './player.css';

function launchUrl(artifact: MuseumArtifact) {
  const { id, commit, digest } = artifact;
  return `/api/simulations/${id}/${commit}/launch?${new URLSearchParams({ digest })}`;
}

export function SimulationPlayer({
  resolve,
  title,
}: {
  resolve: (signal: AbortSignal) => Promise<MuseumArtifact>;
  title: string;
}) {
  const operation = useRef<AbortController | null>(null);
  const [frame, setFrame] = useState<{ url: string; commit: string }>();
  const [state, setState] = useState<'idle' | 'loading' | 'ready' | 'error'>(
    'idle',
  );

  useEffect(() => () => operation.current?.abort(), []);
  useEffect(() => {
    if (state !== 'loading') return;
    const timeout = window.setTimeout(() => {
      operation.current?.abort();
      setFrame(undefined);
      setState('error');
    }, 30_000);
    return () => window.clearTimeout(timeout);
  }, [state, frame]);

  function close() {
    operation.current?.abort();
    setFrame(undefined);
    setState('idle');
  }

  async function launch() {
    operation.current?.abort();
    const controller = new AbortController();
    operation.current = controller;
    setFrame(undefined);
    setState('loading');
    try {
      const artifact = await resolve(controller.signal);
      const response = await fetch(launchUrl(artifact), {
        signal: controller.signal,
      });
      if (!response.ok) throw new Error();
      const { url } = await response.json();
      const target = new URL(url);
      if (
        target.origin === location.origin ||
        target.protocol !== location.protocol ||
        !target.pathname.startsWith(
          `/bundles/${artifact.id}/${artifact.commit}/`,
        )
      )
        throw new Error();
      if (!controller.signal.aborted)
        setFrame({ url: target.href, commit: artifact.commit });
    } catch {
      if (!controller.signal.aborted) setState('error');
    }
  }

  return (
    <div className="simulation-player">
      <div className="simulation-player-actions">
        <Button onClick={() => void launch()} disabled={state === 'loading'}>
          {frame
            ? 'Recharger la simulation'
            : state === 'error'
              ? 'Réessayer'
              : 'Lancer la simulation'}
        </Button>
        {(frame || state === 'loading') && (
          <Button onClick={close}>Fermer la simulation</Button>
        )}
      </div>
      {state === 'loading' && <p role="status">Chargement de la simulation…</p>}
      {state === 'error' && (
        <p role="alert">Impossible de charger cette simulation.</p>
      )}
      {frame && (
        <>
          <p>
            Build <code>{frame.commit.slice(0, 12)}</code>
          </p>
          <iframe
            title={title}
            src={frame.url}
            sandbox="allow-scripts allow-same-origin"
            referrerPolicy="no-referrer"
            allowFullScreen
            onLoad={() => setState('ready')}
          />
        </>
      )}
    </div>
  );
}
