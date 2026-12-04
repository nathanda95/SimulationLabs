import { useState } from 'react';
import type { MuseumPiece } from '@simulation-academy/domain';
import orbitPreview from './orbit-preview.png';
import './museum.css';

export function MuseumThumbnail({ kind }: { kind: MuseumPiece['thumbnail'] }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className="museum-thumbnail">
      {!failed ? (
        <img
          src={orbitPreview}
          alt={
            kind === 'orbit-preview'
              ? 'Signal cyan sur une orbite elliptique'
              : 'Illustration générique de la pièce'
          }
          onError={() => setFailed(true)}
        />
      ) : (
        <span className="museum-thumbnail-fallback">
          <span aria-hidden="true">◇</span> Miniature indisponible
        </span>
      )}
    </div>
  );
}
