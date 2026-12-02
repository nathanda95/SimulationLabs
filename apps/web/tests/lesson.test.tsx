// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { Lesson } from '../src/workshop/lesson';

afterEach(cleanup);

test('un cours ne crée ni contenu HTML brut, ni lien JavaScript, ni image distante', () => {
  const { container } = render(
    <Lesson
      lesson={{
        learningObjectives: [],
        illustrations: [],
        simulations: [],
        documents: [
          {
            id: 'course',
            title: 'Cours',
            markdown: [
              '# Démonstration',
              '<img src="x" onerror="alert(1)">',
              '[Clic](javascript:executer)',
              '![Distante](https://example.invalid/track.png)',
            ].join('\n\n'),
          },
        ],
      }}
    />,
  );
  expect(
    screen.getByRole('navigation', { name: 'Sommaire du cours' }),
  ).toBeTruthy();
  expect(container.querySelector('img, script, [onerror]')).toBeNull();
  expect(container.querySelector('a[href^="javascript:"]')).toBeNull();
});
