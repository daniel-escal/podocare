import { fireEvent, render, screen } from '@testing-library/react-native';
import { PatientAppointment } from '@/features/appointments/PatientAppointment';
import { StaffAppointment } from '@/features/staff/StaffAppointment';
import { api } from '@/lib/api';
import { appointment, clinic, mockSession, Providers } from './fixtures';

function mockApi(permissions: Parameters<typeof appointment>[0]) {
  mockSession('PATIENT');
  jest.spyOn(api.clinic, 'get').mockResolvedValue(clinic);
  jest.spyOn(api.appointments, 'get').mockResolvedValue(appointment(permissions));
  jest.spyOn(api.patients, 'get').mockRejectedValue(new Error('sin datos'));
}

test('el paciente puede cambiar y cancelar si el servidor lo permite', async () => {
  mockApi({ canCancel: true, canReschedule: true });
  const cancel = jest.spyOn(api.appointments, 'cancel').mockResolvedValue(appointment());
  await render(<PatientAppointment id="a1" onReschedule={jest.fn()} />, { wrapper: Providers });
  expect(await screen.findByRole('button', { name: 'Cambiar fecha u hora' })).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Cancelar cita' }));
  await fireEvent.changeText(screen.getByLabelText('Motivo (opcional)'), 'Me ha surgido algo');
  const buttons = screen.getAllByRole('button', { name: 'Cancelar cita' });
  await fireEvent.press(buttons[buttons.length - 1]!);
  expect(cancel).toHaveBeenCalledWith('a1', 'Me ha surgido algo');
});

test('sin permisos explica la política y ofrece llamar', async () => {
  mockApi({});
  await render(<PatientAppointment id="a1" onReschedule={jest.fn()} />, { wrapper: Providers });
  expect(await screen.findByText(/al menos 24 horas/)).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Llamar al 960 000 000' })).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Cancelar cita' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Cambiar fecha u hora' })).toBeNull();
});

test('el personal solo ve las acciones permitidas', async () => {
  mockApi({ canComplete: true });
  await render(<StaffAppointment id="a1" />, { wrapper: Providers });
  expect(await screen.findByRole('button', { name: 'Marcar como completada' })).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'No asistió' })).toBeNull();
});
