import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import LoginPage from '@/pages/auth/LoginPage';
import { safeFrom } from '@/pages/auth/redirect';
import { api } from '@/lib/api';
import { patient, renderApp } from './test-utils';

vi.mock('@/lib/api', () => ({ api: { auth: { restore: vi.fn(), login: vi.fn() } } }));

test.each([
  '//evil.test',
  'https://evil.test',
  '/\\evil.test',
  '/\t/evil.test',
  'evil',
  42,
  undefined,
])('rechaza %j', (from) => {
  expect(safeFrom({ from })).toBeNull();
});

test.each([
  ['/reservar?servicio=s1', '/reservar?servicio=s1'],
  ['//evil.test/robo', '/mis-citas'],
])('tras entrar con from=%s va a %s', async (from, expected) => {
  vi.mocked(api.auth.restore).mockResolvedValue(null);
  vi.mocked(api.auth.login).mockResolvedValue({ accessToken: 't', expiresIn: 900, user: patient });
  const user = userEvent.setup();
  const router = renderApp(
    [
      { path: '/entrar', element: <LoginPage /> },
      { path: '*', element: <p>destino</p> },
    ],
    { pathname: '/entrar', state: { from } },
  );
  await user.type(screen.getByLabelText('Correo'), 'ana@example.test');
  await user.type(screen.getByLabelText('Contraseña'), 'una-clave-larga');
  await user.click(screen.getByRole('button', { name: 'Entrar' }));
  await screen.findByText('destino');
  const { pathname, search } = router.state.location;
  expect(pathname + search).toBe(expected);
});
