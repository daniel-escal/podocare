import type { SessionUser } from '@podocare/contracts';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { createMemoryRouter, RouterProvider, type RouteObject } from 'react-router';
import { SessionProvider } from '@/lib/session';

export const patient: SessionUser = {
  id: 'u1',
  email: 'ana@example.test',
  role: 'PATIENT',
  firstName: 'Ana',
  lastName: 'Pérez',
  phone: '600000000',
  patientId: 'p1',
  professionalId: null,
  canManageAvailability: false,
  preferences: {
    emailEnabled: true,
    pushEnabled: true,
    remindersEnabled: true,
    announcementsEnabled: true,
  },
};

export function renderApp(
  routes: RouteObject[],
  entry: string | { pathname: string; state: unknown },
) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const router = createMemoryRouter(routes, { initialEntries: [entry] });
  render(
    <QueryClientProvider client={client}>
      <SessionProvider>
        <RouterProvider router={router} />
      </SessionProvider>
    </QueryClientProvider>,
  );
  return router;
}
