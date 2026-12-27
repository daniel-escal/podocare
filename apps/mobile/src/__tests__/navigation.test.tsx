import { renderRouter, screen } from 'expo-router/testing-library';
import { api } from '@/lib/api';
import { clinic, mockSession } from './fixtures';

beforeEach(() => {
  jest.spyOn(api.clinic, 'get').mockResolvedValue(clinic);
  jest.spyOn(api.services, 'list').mockResolvedValue([]);
  jest.spyOn(api.professionals, 'list').mockResolvedValue([]);
  jest
    .spyOn(api.appointments, 'list')
    .mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 100 });
  jest.spyOn(api.notifications, 'list').mockResolvedValue({ items: [], unread: 0 });
});

const tab = (name: string) => screen.queryByRole('button', { name: new RegExp(`^${name}`) });

test('sin sesión se muestra la bienvenida', async () => {
  mockSession(null);
  await renderRouter('./src/app');
  expect(await screen.findByRole('button', { name: 'Reservar cita' })).toBeOnTheScreen();
});

test('un paciente ve sus pestañas', async () => {
  mockSession('PATIENT');
  await renderRouter('./src/app');
  expect(await screen.findByText('Hola, Lucía')).toBeOnTheScreen();
  for (const name of ['Inicio', 'Reservar', 'Mis citas', 'Perfil'])
    expect(screen.getAllByText(name).length).toBeGreaterThan(0);
  expect(screen.queryByText('Disponibilidad')).toBeNull();
});

test('podología ve las pestañas del personal', async () => {
  mockSession('PODIATRIST');
  await renderRouter('./src/app');
  expect(await screen.findByText('Sin citas hoy')).toBeOnTheScreen();
  for (const name of ['Hoy', 'Agenda', 'Disponibilidad', 'Perfil'])
    expect(screen.getAllByText(name).length).toBeGreaterThan(0);
  expect(screen.queryByText('Reservar')).toBeNull();
  expect(tab('Reservar')).toBeNull();
});
