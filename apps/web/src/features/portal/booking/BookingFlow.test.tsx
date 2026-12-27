import { ApiError } from '@podocare/api-client';
import {
  suggestSlots,
  toLocalDate,
  type Appointment,
  type PublicClinic,
} from '@podocare/contracts';
import { screen } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';
import userEvent from '@testing-library/user-event';
import BookingPage from '@/pages/portal/BookingPage';
import { api } from '@/lib/api';
import { addDays } from '../dates';
import { patient, renderApp } from '../test-utils';

vi.mock('@/lib/api', () => ({
  api: {
    auth: { restore: vi.fn(), register: vi.fn() },
    clinic: { get: vi.fn() },
    services: { list: vi.fn() },
    professionals: { list: vi.fn() },
    availability: vi.fn(),
    appointments: { create: vi.fn(), get: vi.fn() },
  },
}));

// La casilla de Radix lo necesita y jsdom no lo trae.
vi.stubGlobal(
  'ResizeObserver',
  class {
    observe() {}
    unobserve() {}
    disconnect() {}
  },
);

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

const confirmUrl = `/reservar?servicio=s1&hora=${encodeURIComponent(startsAt)}`;

async function fillAccount(user: ReturnType<typeof userEvent.setup>) {
  await user.type(await screen.findByLabelText('Nombre'), 'Ana');
  await user.type(screen.getByLabelText('Apellidos'), 'Pérez');
  await user.type(screen.getByLabelText('Teléfono'), '600000000');
  await user.type(screen.getByLabelText('Correo'), 'ana@example.test');
  await user.type(screen.getByLabelText('Contraseña'), 'tres palabras seguidas');
  await user.click(screen.getByRole('checkbox'));
  await user.click(screen.getByRole('button', { name: 'Confirmar cita' }));
}

test('con sesión se reserva en tres toques', async () => {
  vi.mocked(api.appointments.create).mockResolvedValue(appointment);
  const user = userEvent.setup();
  const router = renderApp(routes, '/reservar');

  await user.click(await screen.findByRole('button', { name: /Consulta/ }));
  await user.click(await screen.findByRole('button', { name: /de la mañana/ }));
  await user.click(screen.getByRole('button', { name: 'Confirmar cita' }));

  expect(await screen.findByRole('heading', { name: 'Cita confirmada' })).toBeInTheDocument();
  expect(api.appointments.create).toHaveBeenCalledWith({
    serviceId: 's1',
    professionalId: null,
    startsAt,
  });
  expect(new URLSearchParams(router.state.location.search).get('confirmada')).toBe('a1');
});

test('se puede elegir otro día y otra hora, y volver', async () => {
  const user = userEvent.setup();
  renderApp(routes, '/reservar?servicio=s1');

  await user.click(await screen.findByRole('button', { name: 'Ver otros días y horas' }));
  // Si mañana cae en el mes siguiente hay que pasar de mes.
  if (day.slice(8) === '01')
    await user.click(screen.getByRole('button', { name: 'Mes siguiente' }));
  await user.click(await screen.findByRole('button', { name: /con huecos/ }));
  await user.click(await screen.findByRole('button', { name: /^\d\d:\d\d$/ }));
  expect(screen.getByRole('region', { name: 'Tu cita' })).toHaveTextContent('Consulta');
  await user.click(screen.getByRole('button', { name: 'Volver' }));
  expect(screen.getByRole('heading', { name: 'Elige la hora' })).toBeInTheDocument();
});

test('sin cuenta, un solo botón la crea y reserva', async () => {
  vi.mocked(api.auth.restore).mockResolvedValue(null);
  vi.mocked(api.auth.register).mockResolvedValue({
    accessToken: 't',
    expiresIn: 900,
    user: patient,
  });
  vi.mocked(api.appointments.create).mockResolvedValue(appointment);
  const user = userEvent.setup();
  renderApp(routes, confirmUrl);

  await fillAccount(user);

  expect(await screen.findByRole('heading', { name: 'Cita confirmada' })).toBeInTheDocument();
  expect(api.auth.register).toHaveBeenCalledTimes(1);
});

test('si la hora se ocupa mientras se crea la cuenta, lo explica y deja elegir otra', async () => {
  vi.mocked(api.auth.restore).mockResolvedValue(null);
  vi.mocked(api.auth.register).mockResolvedValue({
    accessToken: 't',
    expiresIn: 900,
    user: patient,
  });
  vi.mocked(api.appointments.create).mockRejectedValue(
    new ApiError(409, 'SLOT_TAKEN', 'Esa hora acaba de ocuparse.'),
  );
  const user = userEvent.setup();
  const router = renderApp(routes, confirmUrl);

  await fillAccount(user);

  expect(await screen.findByRole('alert')).toHaveTextContent('acaba de ocuparla otra persona');
  expect(await screen.findByRole('button', { name: /de la mañana/ })).toBeInTheDocument();
  const query = new URLSearchParams(router.state.location.search);
  expect([query.get('servicio'), query.get('hora')]).toEqual(['s1', null]);
});

test('si el correo ya tiene cuenta, indica cómo seguir y no reserva', async () => {
  vi.mocked(api.auth.restore).mockResolvedValue(null);
  vi.mocked(api.auth.register).mockRejectedValue(
    new ApiError(409, 'EMAIL_TAKEN', 'Ya existe una cuenta con ese correo'),
  );
  const user = userEvent.setup();
  renderApp(routes, confirmUrl);

  await fillAccount(user);

  expect(await screen.findByRole('alert')).toHaveTextContent('Entra con tu cuenta');
  expect(api.appointments.create).not.toHaveBeenCalled();
});

test('propone tres días distintos, y el segundo por la tarde', () => {
  const at = (date: string, hour: string) => ({
    startsAt: `${date}T${hour}:00.000Z`,
    endsAt: `${date}T${hour}:30.000Z`,
    professionalIds: ['pr1'],
  });
  const days = ['2026-02-02', '2026-02-03', '2026-02-04', '2026-02-05', '2026-02-06'].map(
    (date, i) => ({ date, slots: i === 2 ? [] : [at(date, '09:00'), at(date, '16:00')] }),
  );
  expect(suggestSlots(days, TZ).map((s) => s.startsAt.slice(0, 16))).toEqual([
    '2026-02-02T09:00',
    '2026-02-03T16:00',
    '2026-02-05T09:00',
  ]);
});
