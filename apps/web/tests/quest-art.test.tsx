// @vitest-environment jsdom
import { afterEach, expect, test } from 'vitest';
import { useState } from 'react';
import { cleanup, render, screen, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { questArt, resolveQuestArt } from '../src/campaign/quest-model';
import { QuestBrief } from '../src/campaign/quest-art';
import { SystemMap } from '../src/campaign/system-map';
import type { MapNode } from '../src/campaign/model';

afterEach(cleanup);

test('les métadonnées graphiques valides et le repli générique sont indépendants du catalogue', () => {
  expect(
    resolveQuestArt({ family: 'probe', name: 'Sonde fictive' }),
  ).toMatchObject({
    family: 'probe',
    name: 'Sonde fictive',
  });
  const fallback = questArt('fixture-quete-sans-art');
  expect(fallback).toMatchObject({
    family: 'satellite',
    name: 'Balise secondaire',
  });
  expect(resolveQuestArt({ family: '__proto__', name: 'Invalide' })).toEqual(
    fallback,
  );
  expect(resolveQuestArt({ family: 'probe', name: '  ' })).toEqual(fallback);
  expect(questArt('quest-comete-neon').family).toBe('anomaly');
  render(
    <QuestBrief
      id="fixture-quete-sans-art"
      status="available"
      xp={0}
      xpCap={60}
    />,
  );
  expect(screen.getByText('Récompense prévue · jusqu’à 0 XP')).toBeTruthy();
});

test('la carte révèle le signal à la sélection et la liste conserve tous les états des quêtes', async () => {
  const user = userEvent.setup();
  const statuses = [
    'available',
    'locked',
    'in_progress',
    'completed',
    'unknown',
    'available',
    'available',
  ] as const;
  const nodes: MapNode[] = statuses.map((status, index) => ({
    id: 'fixture-quete-' + (index + 1),
    title: 'Quête fictive ' + (index + 1),
    kind: 'quest',
    number: String(index + 1),
    prerequisites: [],
    status,
  }));

  function Fixture() {
    const [selectedId, setSelectedId] = useState<string>();
    return (
      <SystemMap
        worldId="world-01"
        worldStatus="available"
        nodes={nodes}
        selectedId={selectedId}
        onSelect={setSelectedId}
      />
    );
  }

  render(<Fixture />);
  const region = screen.getByRole('region', {
    name: 'Carte orbitale défilante',
  });
  const byButton = (name: RegExp) =>
    within(region).getByRole('button', { name });
  expect(within(region).getAllByRole('button')).toHaveLength(6);
  expect(byButton(/fictive 1 Disponible · Signal non découvert/)).toBeTruthy();
  expect(byButton(/fictive 2 Verrouillé/)).toBeTruthy();
  expect(byButton(/fictive 3 En cours/)).toBeTruthy();
  expect(byButton(/fictive 4 Terminé/)).toBeTruthy();
  expect(byButton(/fictive 5 Session requise/)).toBeTruthy();

  const signal = byButton(/fictive 1 Disponible/);
  signal.focus();
  await user.keyboard('{Enter}');
  expect(signal.getAttribute('aria-pressed')).toBe('true');
  expect(signal.querySelector('[data-quest-state="available"]')).toBeTruthy();
  expect(screen.getByText('Objet identifié · Balise secondaire')).toBeTruthy();

  await user.click(screen.getByRole('button', { name: /^Liste$/ }));
  const list = screen.getByRole('list', { name: 'Liste des activités' });
  expect(within(list).getAllByRole('button')).toHaveLength(7);
  expect(
    within(list).getByRole('button', { name: 'Quête fictive 1 Disponible' }),
  ).toBeTruthy();
});
