// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { afterEach, expect, test, vi } from 'vitest';
import { AppShell, Button, Medal, WorldNode, XPBar } from '../src/index.js';

afterEach(cleanup);

test('le shell expose une navigation nommée et un lien d’évitement', () => {
  render(
    <AppShell
      brandHref="/"
      navigation={[
        { href: '#orbites', label: 'Orbites', symbol: '◎', current: true },
      ]}
    >
      <h1>Catalogue</h1>
    </AppShell>,
  );
  expect(
    screen.getByRole('navigation', { name: 'Navigation principale' }),
  ).toBeTruthy();
  expect(
    screen.getByRole('link', { name: 'Orbites' }).getAttribute('aria-current'),
  ).toBe('location');
  expect(
    screen.getByRole('link', { name: 'Aller au contenu' }).getAttribute('href'),
  ).toBe('#main-content');
  expect(screen.getByRole('main').id).toBe('main-content');
});

test('les commandes désactivées sont ignorées au clavier', async () => {
  const user = userEvent.setup();
  const action = vi.fn();
  render(
    <>
      <Button disabled onClick={action}>
        Indisponible
      </Button>
      <WorldNode
        label="Secteur 01"
        number="01"
        state="available"
        selected
        onSelect={action}
      />
      <WorldNode
        label="Secteur 02"
        number="02"
        state="locked"
        selected={false}
        onSelect={action}
      />
    </>,
  );
  await user.tab();
  const world = screen.getByRole('button', {
    name: 'Secteur 01 Disponible',
    pressed: true,
  });
  expect(document.activeElement).toBe(world);
  await user.keyboard('{Enter}');
  expect(action).toHaveBeenCalledOnce();
  await user.tab();
  expect(document.activeElement).toBe(document.body);
});

test('les médailles et la progression exposent leurs libellés', () => {
  render(
    <>
      <Medal tier="bronze" />
      <Medal tier="silver" />
      <Medal tier="gold" />
      <XPBar value={620} max={750} />
    </>,
  );
  for (const label of ['Bronze', 'Argent', 'Or'])
    expect(screen.getByText(label)).toBeTruthy();
  const progress = screen.getByRole('progressbar', { name: 'Progression XP' });
  expect(progress.getAttribute('value')).toBe('620');
  expect(progress.getAttribute('max')).toBe('750');
  expect(progress.getAttribute('aria-valuetext')).toBe('620 / 750 XP');
});
