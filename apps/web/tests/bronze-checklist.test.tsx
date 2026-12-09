// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { afterEach, expect, test, vi } from 'vitest';
import { MedalChecklist } from '../src/workshop/medal-checklist';

const showModalDescriptor = Object.getOwnPropertyDescriptor(
  HTMLDialogElement.prototype,
  'showModal',
);
function mockNativeDialog() {
  Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
    configurable: true,
    value(this: HTMLDialogElement) {
      this.open = true;
    },
  });
}

const state = { earned: false, totalXp: 0, catalogVersion: '0.4.0' };
const objectives = ['Premier critère fictif', 'Second critère fictif'];

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  if (showModalDescriptor)
    Object.defineProperty(
      HTMLDialogElement.prototype,
      'showModal',
      showModalDescriptor,
    );
  else Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal');
});

test('la checklist exige tous les critères et affiche le gain confirmé', async () => {
  const user = userEvent.setup();
  mockNativeDialog();
  const claim = vi.fn<(url: string, request: RequestInit) => Promise<Response>>(
    async () =>
      Response.json({
        status: 'completed',
        totalXp: 100,
        xpGained: 100,
      }),
  );
  const onClaim = vi.fn();
  vi.stubGlobal('fetch', claim);
  render(
    <MedalChecklist
      nodeId="fixture-a"
      tier="bronze"
      locked={false}
      objectives={objectives}
      state={state}
      onClaim={onClaim}
    />,
  );
  const button = screen.getByRole<HTMLButtonElement>('button', {
    name: 'Valider le Bronze',
  });
  await user.click(screen.getByRole('checkbox', { name: objectives[0] }));
  expect(button.disabled).toBe(true);
  await user.click(button);
  expect(claim).not.toHaveBeenCalled();
  await user.click(screen.getByRole('checkbox', { name: objectives[1] }));
  await user.click(button);
  expect(claim).toHaveBeenCalledOnce();
  expect(claim.mock.calls[0]?.[0]).toBe(
    '/api/experiments/fixture-a/medals/bronze/claim',
  );
  expect(JSON.parse(String(claim.mock.calls[0]?.[1].body))).toEqual({
    catalogVersion: '0.4.0',
    checkedCriteria: [0, 1],
  });
  expect(await screen.findByText('+100 XP')).toBeTruthy();
  expect(onClaim).toHaveBeenCalledWith({
    status: 'completed',
    totalXp: 100,
    xpGained: 100,
  });
});

test('une erreur conserve les cases et une confirmation à zéro XP ne déclenche aucun bonus', async () => {
  const user = userEvent.setup();
  const claim = vi
    .fn(async () =>
      Response.json({ status: 'completed', totalXp: 100, xpGained: 0 }),
    )
    .mockResolvedValueOnce(new Response(null, { status: 500 }));
  vi.stubGlobal('fetch', claim);
  render(
    <MedalChecklist
      nodeId="fixture-a"
      tier="bronze"
      locked={false}
      objectives={objectives.slice(0, 1)}
      state={state}
      onClaim={() => undefined}
    />,
  );
  await user.click(screen.getByRole('checkbox', { name: objectives[0] }));
  await user.click(screen.getByRole('button', { name: 'Valider le Bronze' }));
  expect(await screen.findByRole('alert')).toBeTruthy();
  expect(screen.getByRole<HTMLInputElement>('checkbox').checked).toBe(true);
  await user.click(screen.getByRole('button', { name: 'Valider le Bronze' }));
  expect(await screen.findByText('Bronze obtenu')).toBeTruthy();
  expect(screen.queryByRole('dialog')).toBeNull();
});

test('une nouvelle récompense confirmée à zéro XP présente les jalons', async () => {
  const user = userEvent.setup();
  mockNativeDialog();
  vi.stubGlobal(
    'fetch',
    vi.fn(async () =>
      Response.json({
        status: 'completed',
        totalXp: 100,
        xpGained: 0,
        presentation: {
          fresh: true,
          milestones: [
            { id: 'fixture-skill', title: 'Compétence fictive', kind: 'skill' },
          ],
        },
      }),
    ),
  );
  render(
    <MedalChecklist
      nodeId="fixture-a"
      tier="bronze"
      locked={false}
      objectives={objectives.slice(0, 1)}
      state={state}
      onClaim={() => undefined}
    />,
  );
  await user.click(screen.getByRole('checkbox', { name: objectives[0] }));
  await user.click(screen.getByRole('button', { name: 'Valider le Bronze' }));
  const dialog = await screen.findByRole('dialog', {
    name: 'Médaille Bronze obtenue',
  });
  expect(dialog.textContent).toContain('Compétence fictive');
  expect(dialog.textContent).toContain('0 XP supplémentaire');
});
