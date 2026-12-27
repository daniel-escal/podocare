import { ApiError } from '@podocare/api-client';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { api } from '@/lib/api';
import { addDays, longDate, toInstant, todayIn } from '@/lib/dates';
import { appointment, clinic, mockSession, service, user } from './fixtures';

const date = addDays(todayIn(clinic.timezone), 2);
const slot = (time: string) => ({
  startsAt: toInstant(date, time, clinic.timezone),
  endsAt: toInstant(date, '23:00', clinic.timezone),
  professionalIds: ['p1'],
});

function mockApi(role: 'PATIENT' | null = 'PATIENT') {
  mockSession(role);
  jest
    .spyOn(api.appointments, 'list')
    .mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 100 });
  jest.spyOn(api.appointments, 'get').mockResolvedValue(appointment());
  jest.spyOn(api.notifications, 'list').mockResolvedValue({ items: [], unread: 0 });
  jest.spyOn(api.clinic, 'get').mockResolvedValue(clinic);
  jest.spyOn(api.services, 'list').mockResolvedValue([service]);
  jest.spyOn(api.professionals, 'list').mockResolvedValue([
    {
      id: 'p1',
      firstName: 'Marta',
      lastName: 'Demo',
      title: 'Podóloga',
      bio: null,
      color: '#134B50',
      isActive: true,
      serviceIds: ['s1'],
    },
  ]);
  return jest.spyOn(api, 'availability').mockResolvedValue({
    timezone: clinic.timezone,
    days: [{ date, slots: [slot('10:00'), slot('10:45')] }],
  });
}

const press = async (name: string | RegExp) =>
  fireEvent.press(await screen.findByRole('button', { name }));
const quick = `${longDate(date)}, 10:00 de la mañana`;

async function fillAccount() {
  for (const [label, value] of [
    ['Nombre', 'Lucía'],
    ['Apellidos', 'Demo'],
    ['Correo', 'demo@podocare.test'],
    ['Teléfono', '600 000 000'],
    ['Contraseña', 'tres palabras seguidas'],
  ] as const)
    await fireEvent.changeText(await screen.findByLabelText(label), value);
  await fireEvent.press(screen.getByRole('checkbox'));
  await press('Confirmar cita');
}
const mockRegister = () =>
  jest
    .spyOn(api.auth, 'register')
    .mockResolvedValue({ accessToken: 't', expiresIn: 900, user: user('PATIENT') });
const slotTaken = () =>
  jest
    .spyOn(api.appointments, 'create')
    .mockRejectedValue(new ApiError(409, 'SLOT_TAKEN', 'Ocupado'));

afterEach(() => jest.restoreAllMocks());

test('con sesión se reserva en tres toques', async () => {
  mockApi();
  const create = jest.spyOn(api.appointments, 'create').mockResolvedValue(appointment());
  await renderRouter('./src/app', { initialUrl: '/book' });
  await press(/^Quiropodia/);
  await press(quick);
  await press('Confirmar cita');
  expect(await screen.findByText('Cita confirmada')).toBeOnTheScreen();
  expect(create).toHaveBeenCalledWith({
    serviceId: 's1',
    professionalId: null,
    startsAt: slot('10:00').startsAt,
  });
});

test('se puede elegir otro día y otra hora, y volver', async () => {
  mockApi();
  await renderRouter('./src/app', { initialUrl: '/book' });
  await press(/^Quiropodia/);
  await press('Ver otros días y horas');
  await press(longDate(date));
  await press('A las 10:45');
  expect(await screen.findByText('10:45 de la mañana')).toBeOnTheScreen();
  await press('Volver');
  expect(await screen.findByText('Elige la hora')).toBeOnTheScreen();
});

test('si la hora se ocupa, lo explica, recarga y conserva el servicio', async () => {
  const availability = mockApi();
  slotTaken();
  await renderRouter('./src/app', { initialUrl: '/book' });
  await press(/^Quiropodia/);
  await press(quick);
  const calls = availability.mock.calls.length;
  await press('Confirmar cita');
  expect(await screen.findByText(/acaba de ocuparla otra persona/)).toBeOnTheScreen();
  expect(screen.getByText('¿Cuándo quieres venir?')).toBeOnTheScreen();
  expect(availability.mock.calls.length).toBeGreaterThan(calls);
});

test('sin cuenta se empieza por la cita, y un solo botón crea la cuenta y reserva', async () => {
  mockApi(null);
  const register = mockRegister();
  jest.spyOn(api.appointments, 'create').mockResolvedValue(appointment());
  await renderRouter('./src/app');
  await press('Reservar cita');
  await press(/^Quiropodia/);
  await press(quick);
  await fillAccount();
  expect(await screen.findByText('Cita confirmada')).toBeOnTheScreen();
  expect(register).toHaveBeenCalledTimes(1);
});

test('si la hora se ocupa mientras se crea la cuenta, sigue ya dentro y elige otra', async () => {
  mockApi(null);
  mockRegister();
  slotTaken();
  await renderRouter('./src/app');
  await press('Reservar cita');
  await press(/^Quiropodia/);
  await press(quick);
  await fillAccount();
  expect(await screen.findByText(/acaba de ocuparla otra persona/)).toBeOnTheScreen();
  expect(screen.getByText('¿Cuándo quieres venir?')).toBeOnTheScreen();
});

test('quien ya tiene cuenta entra a mitad de la reserva sin perder la hora', async () => {
  mockApi(null);
  jest
    .spyOn(api.auth, 'login')
    .mockResolvedValue({ accessToken: 't', expiresIn: 900, user: user('PATIENT') });
  await renderRouter('./src/app');
  await press('Reservar cita');
  await press(/^Quiropodia/);
  await press(quick);
  await press('Ya tengo cuenta');
  await fireEvent.changeText(
    (await screen.findAllByLabelText('Correo')).at(-1)!,
    'demo@podocare.test',
  );
  await fireEvent.changeText(screen.getAllByLabelText('Contraseña').at(-1)!, 'secreta');
  await press('Entrar');
  expect(await screen.findByText('¿Está todo bien?')).toBeOnTheScreen();
  expect(await screen.findByText('10:00 de la mañana')).toBeOnTheScreen();
});
