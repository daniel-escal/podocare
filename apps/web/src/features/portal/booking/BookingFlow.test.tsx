import { ApiError } from '@podocare/api-client';
import { toLocalDate, type Appointment, type PublicClinic } from '@podocare/contracts';
import { screen, within } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';
import userEvent from '@testing-library/user-event';
import BookingPage from '@/pages/portal/BookingPage';
import { api } from '@/lib/api';
import { addDays } from '../dates';
import { patient, renderApp } from '../test-utils';

vi.mock('@/lib/api', () => ({
  api: {
    auth: { restore: vi.fn() },
    clinic: { get: vi.fn() },
    services: { list: vi.fn() },
    professionals: { list: vi.fn() },
    availability: vi.fn(),
    appointments: { create: vi.fn(), get: vi.fn() },
  },
}));

const TZ = 'Europe/Madrid';
const day = addDays(toLocalDate(new Date(), TZ), 1);
const startsAt = `${day}T09:00:00.000Z`;
const clinic: PublicClinic = {
  id: 'c',
  name: 'Clínica',
  timezone: TZ,
  address: 'Calle 1',
  city: 'Valencia',
  postalCode: '46000',
  phone: '960 000 000',
  email: 'a@b.test',
  maxAdvanceDays: 60,
  minNoticeMinutes: 120,
  cancellationNoticeHours: 24,
  rescheduleNoticeHours: 24,
  openingHours: [],
  closures: [],
};
const appointment: Appointment = {
  id: 'a1',
  startsAt,
  endsAt: `${day}T09:30:00.000Z`,
  status: 'CONFIRMED',
  priceCents: 3500,
  durationMinutes: 30,
  service: { id: 's1', name: 'Consulta', preparation: 'Trae calzado.' },
  professional: {
    id: 'pr1',
    firstName: 'Marta',
    lastName: 'Vidal',
    title: 'Podóloga',
    color: '#134B50',
  },
  patient: { id: 'p1', firstName: 'Ana', lastName: 'Pérez', phone: '600000000' },
  payment: null,
  cancelReason: null,
  cancelledAt: null,
  createdAt: startsAt,
  permissions: {
    canCancel: true,
    canReschedule: true,
    canComplete: false,
    canMarkNoShow: false,
    canRecordPayment: false,
    canRefund: false,
  },
};

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(api.auth.restore).mockResolvedValue({
    accessToken: 't',
    expiresIn: 900,
    user: patient,
  });
  vi.mocked(api.clinic.get).mockResolvedValue(clinic);
  vi.mocked(api.services.list).mockResolvedValue([
    {
      id: 's1',
      name: 'Consulta',
      description: '',
      durationMinutes: 30,
      bufferMinutes: 0,
      priceCents: 3500,
      preparation: 'Trae calzado.',
      isActive: true,
      professionalIds: ['pr1'],
    },
  ]);
  vi.mocked(api.professionals.list).mockResolvedValue([
    {
      id: 'pr1',
      firstName: 'Marta',
      lastName: 'Vidal',
      title: 'Podóloga',
      bio: null,
      color: '#134B50',
      isActive: true,
      serviceIds: ['s1'],
    },
  ]);
  vi.mocked(api.availability).mockResolvedValue({
    timezone: TZ,
    days: [
      { date: day, slots: [{ startsAt, endsAt: appointment.endsAt, professionalIds: ['pr1'] }] },
    ],
  });
  vi.mocked(api.appointments.get).mockResolvedValue(appointment);
});

const routes = [{ path: '/reservar', element: <BookingPage /> }];

test('reserva de principio a fin con «primero disponible»', async () => {
  vi.mocked(api.appointments.create).mockResolvedValue(appointment);
  const user = userEvent.setup();
  const router = renderApp(routes, '/reservar');

  await user.click(await screen.findByRole('button', { name: /Consulta/ }));
  await user.click(screen.getByRole('button', { name: /Primero disponible/ }));
  // Si mañana cae en el mes siguiente hay que pasar de mes.
  if (day.slice(8) === '01')
    await user.click(screen.getByRole('button', { name: 'Mes siguiente' }));
  await user.click(await screen.findByRole('button', { name: /con huecos/ }));
  await user.click(await screen.findByRole('button', { name: /^\d\d:\d\d$/ }));
  await user.click(screen.getByRole('button', { name: 'Continuar' }));
  expect(
    within(screen.getByRole('region', { name: 'Tu cita' })).getByText('Primero disponible'),
  ).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Confirmar cita' }));

  expect(await screen.findByRole('heading', { name: 'Cita confirmada' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Añadir al calendario' })).toBeInTheDocument();
  expect(api.appointments.create).toHaveBeenCalledWith({
    serviceId: 's1',
    professionalId: null,
    startsAt,
  });
  expect(new URLSearchParams(router.state.location.search).get('confirmada')).toBe('a1');
});

test('si el hueco se ocupa, lo explica, recarga y conserva el resto', async () => {
  vi.mocked(api.appointments.create).mockRejectedValue(
    new ApiError(409, 'SLOT_TAKEN', 'Esa hora acaba de ocuparse.'),
  );
  const user = userEvent.setup();
  const router = renderApp(
    routes,
    `/reservar?servicio=s1&profesional=pr1&fecha=${day}&hora=${encodeURIComponent(startsAt)}&paso=6`,
  );

  await user.click(await screen.findByRole('button', { name: 'Confirmar cita' }));

  expect(await screen.findByRole('alert')).toHaveTextContent('Esa hora acaba de ocuparse.');
  expect(screen.getByRole('heading', { name: 'Elige la hora' })).toBeInTheDocument();
  const query = new URLSearchParams(router.state.location.search);
  expect([
    query.get('servicio'),
    query.get('profesional'),
    query.get('fecha'),
    query.get('hora'),
  ]).toEqual(['s1', 'pr1', day, null]);
  expect(vi.mocked(api.availability).mock.calls.length).toBeGreaterThan(0);
});

test('sin sesión pide cuenta y recuerda la selección', async () => {
  vi.mocked(api.auth.restore).mockResolvedValue(null);
  renderApp(
    routes,
    `/reservar?servicio=s1&profesional=pr1&fecha=${day}&hora=${encodeURIComponent(startsAt)}`,
  );
  expect(await screen.findByRole('link', { name: 'Crear cuenta' })).toBeInTheDocument();
});
