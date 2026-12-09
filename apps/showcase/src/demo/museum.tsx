import { useState } from 'react';
import { Medal } from '@simulation-academy/ui';
import { local } from '../language';

const versions = [
  {
    id: '1.0',
    title: local('Émission unique', 'Single emission'),
    sources: 1,
    damping: 0.96,
  },
  {
    id: '1.1',
    title: local('Interférences', 'Interference'),
    sources: 2,
    damping: 0.985,
  },
];

export function Museum({ complete }: { complete: boolean }) {
  const [compare, setCompare] = useState(false);
  return (
    <section className="demo-panel museum">
      {complete ? (
        <>
          <Medal tier="bronze" />
          <h2>{local('Champ d’ondes', 'Wave field')}</h2>
          <p>
            {local(
              'Une création fictive et deux configurations de démonstration.',
              'A fictional creation with two demo configurations.',
            )}
          </p>
          <div className="museum-versions">
            {versions.map(({ id, title, sources, damping }) => (
              <article key={id}>
                <h3>
                  {title} · v{id}
                </h3>
                <p>
                  {local('Sources', 'Sources')} {sources} ·{' '}
                  {local('Amortissement', 'Damping')} {damping}
                </p>
                <a href={sources === 1 ? '#atelier' : '#atelier-interferences'}>
                  {local('Essayer cette version', 'Try this version')}
                </a>
              </article>
            ))}
          </div>
          <button aria-pressed={compare} onClick={() => setCompare(!compare)}>
            {local('Comparer les versions', 'Compare versions')}
          </button>
          {compare && (
            <table className="museum-comparison">
              <caption>
                {local(
                  'Comparaison des configurations',
                  'Configuration comparison',
                )}
              </caption>
              <thead>
                <tr>
                  <th scope="col">{local('Paramètre', 'Setting')}</th>
                  {versions.map(({ id }) => (
                    <th key={id} scope="col">
                      v{id}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">Sources</th>
                  {versions.map(({ id, sources }) => (
                    <td key={id}>{sources}</td>
                  ))}
                </tr>
                <tr>
                  <th scope="row">{local('Amortissement', 'Damping')}</th>
                  {versions.map(({ id, damping }) => (
                    <td key={id}>{damping}</td>
                  ))}
                </tr>
              </tbody>
            </table>
          )}
        </>
      ) : (
        <p>
          {local(
            'Valide le champ d’ondes pour ajouter la création au musée.',
            'Validate the wave field activity to add it to the museum.',
          )}
        </p>
      )}
      <p>
        <a href="#galaxie">
          {local('← Retour à la galaxie', '← Back to the galaxy')}
        </a>
      </p>
    </section>
  );
}
