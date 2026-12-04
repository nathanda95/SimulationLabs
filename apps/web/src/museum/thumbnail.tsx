import { useState } from 'react';
import type { MuseumPiece } from '@simulation-academy/domain';
import orbitPreview from './orbit-preview.png';
import './museum.css';

export function MuseumThumbnail({ kind }: { kind: MuseumPiece['thumbnail'] }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className="museum-thumbnail">
      {kind === 'orbit-preview' && !failed ? (
        <img
          src={orbitPreview}
          alt="Signal cyan sur une orbite elliptique"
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
