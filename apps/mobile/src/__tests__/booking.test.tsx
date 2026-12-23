import { ApiError } from '@podocare/api-client';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { BookingFlow } from '@/features/booking/BookingFlow';
import { api } from '@/lib/api';
import { addDays, longDate, toInstant, todayIn } from '@/lib/dates';
import { appointment, clinic, mockSession, Providers, service } from './fixtures';

jest.mock('expo-router', () => ({ useFocusEffect: () => undefined }));

const date = addDays(todayIn(clinic.timezone), 2);
const slot = (time: string) => ({
  startsAt: toInstant(date, time, clinic.timezone),
  endsAt: toInstant(date, '23:00', clinic.timezone),
  professionalIds: ['p1'],
});

function mockApi() {
  mockSession('PATIENT');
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

async function reachReview() {
  await render(<BookingFlow onBooked={onBooked} />, { wrapper: Providers });
  await fireEvent.press(await screen.findByRole('radio', { name: /Quiropodia/ }));
  await fireEvent.press(await screen.findByRole('radio', { name: /Primero disponible/ }));
  await fireEvent.press(await screen.findByRole('button', { name: longDate(date) }));
  await fireEvent.press(await screen.findByRole('button', { name: 'A las 10:00' }));
  await fireEvent.press(await screen.findByRole('button', { name: 'Continuar' }));
  await screen.findByText('Revisa tu cita');
}
const onBooked = jest.fn();
beforeEach(() => jest.clearAllMocks());

test('reserva una cita paso a paso', async () => {
  mockApi();
  const create = jest.spyOn(api.appointments, 'create').mockResolvedValue(appointment());
  await reachReview();
  expect(screen.getByText('35 €, se paga en la clínica')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Confirmar cita' }));
  await screen.findByText('¿Qué necesitas?');
  expect(create).toHaveBeenCalledWith({
    serviceId: 's1',
    professionalId: null,
    startsAt: slot('10:00').startsAt,
  });
  expect(onBooked).toHaveBeenCalled();
});

test('ante SLOT_TAKEN explica, recarga y vuelve a la hora sin perder lo elegido', async () => {
  const availability = mockApi();
  jest
    .spyOn(api.appointments, 'create')
    .mockRejectedValue(new ApiError(409, 'SLOT_TAKEN', 'Ocupado'));
  await reachReview();
  const calls = availability.mock.calls.length;
  await fireEvent.press(screen.getByRole('button', { name: 'Confirmar cita' }));
  expect(await screen.findByText(/Alguien acaba de reservar ese hueco/)).toBeOnTheScreen();
  expect(screen.getByText('Paso 4 de 6')).toBeOnTheScreen();
  expect(screen.getByText(new RegExp(longDate(date)))).toBeOnTheScreen();
  expect(availability.mock.calls.length).toBeGreaterThan(calls);
  expect(onBooked).not.toHaveBeenCalled();
});
