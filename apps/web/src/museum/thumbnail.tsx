import { useState } from 'react';
import type { MuseumPiece } from '@simulation-academy/domain';
import orbitPreview from './orbit-preview.png';
import './museum.css';

export function MuseumThumbnail({
  kind,
  url,
}: {
  kind: MuseumPiece['thumbnail'];
  url?: string;
}) {
  const [failed, setFailed] = useState<string>();
  const capture = url && failed !== url ? url : undefined;
  const source = capture ?? orbitPreview;
  return (
    <div className="museum-thumbnail">
      {failed !== orbitPreview ? (
        <img
          src={source}
          alt={
            capture
              ? 'Capture de la simulation'
              : kind === 'orbit-preview'
                ? 'Signal cyan sur une orbite elliptique'
                : 'Illustration générique de la pièce'
          }
          onError={() => setFailed(source)}
        />
      ) : (
        <span className="museum-thumbnail-fallback">
          <span aria-hidden="true">◇</span> Miniature indisponible
        </span>
      )}
    </div>
  );
}
