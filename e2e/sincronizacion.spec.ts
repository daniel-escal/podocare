import type { Appointment, AuthResponse, Paginated } from '@podocare/contracts';
import { expect, test } from '@playwright/test';
import { PASSWORD, signIn } from './helpers';

const API = 'http://localhost:4000/api/v1';
const MOBILE = 'http://localhost:8081';

test('una reserva hecha en la web se ve y se cancela en el móvil, y el panel lo refleja', async ({
  page,
  browser,
  request,
}) => {
  await signIn(page, 'paciente', /mis-citas/);
  await page.goto('/');
  await page.getByRole('link', { name: /Estudio biomecánico/ }).click();
  await page.getByRole('button', { name: /Álvaro Ferrer/ }).click();
  await page.getByRole('button', { name: /mes siguiente/i }).click();
  await page
    .getByRole('button', { name: /, con huecos$/ })
    .last()
    .click();
  await page
    .getByRole('button', { name: /^\d{2}:\d{2}$/ })
    .first()
    .click();
  await page.getByRole('button', { name: /Continuar/ }).click();
  await page.getByRole('button', { name: 'Confirmar cita' }).click();
  await expect(page.getByText(/Cita confirmada/i).first()).toBeVisible();

  // La agenda del podólogo la recibe
  const login = await request.post(`${API}/auth/login`, {
    headers: { 'X-Client-Platform': 'mobile' },
    data: { email: 'alvaro@podocare.test', password: PASSWORD },
  });
  const { accessToken } = (await login.json()) as AuthResponse;
  const agenda = async () => {
    const res = await request.get(
      `${API}/appointments?order=desc&pageSize=500&from=${new Date().toISOString()}`,
      { headers: { Authorization: `Bearer ${accessToken}` } },
    );
    return ((await res.json()) as Paginated<Appointment>).items.filter(
      (a) => a.patient.lastName === 'Montes' && a.service.name === 'Estudio biomecánico',
    );
  };
  const booked = (await agenda()).find((a) => a.status === 'CONFIRMED');
  expect(booked).toBeDefined();

  const up = await request.get(MOBILE).then(
    (r) => r.ok(),
    () => false,
  );
  test.skip(!up, 'La app móvil no está en marcha (npm run dev:mobile -- --web)');
  const phone = await (
    await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true })
  ).newPage();
  await phone.goto(MOBILE);
  await phone.getByText('Entrar', { exact: true }).click();
  await phone.getByLabel('Correo').fill('paciente@podocare.test');
  await phone.getByLabel('Contraseña', { exact: true }).fill(PASSWORD);
  await phone.getByRole('button', { name: 'Entrar' }).last().click();
  await phone.getByText('Mis citas', { exact: true }).click();
  await phone.getByText('Estudio biomecánico').last().click();
  await phone.getByRole('button', { name: 'Cancelar cita' }).click();
  await phone.getByRole('button', { name: 'Cancelar cita' }).last().click();
  await expect
    .poll(async () => (await agenda()).find((a) => a.id === booked!.id)?.status)
    .toBe('CANCELLED');

  const desk = await (await browser.newContext({ baseURL: 'http://localhost:5180' })).newPage();
  await signIn(desk, 'recepcion', /panel\/agenda/);
  await desk.goto(`/panel/pacientes/${booked!.patient.id}`);
  await expect(desk.getByText('Cancelada').first()).toBeVisible();
  await page.goto('/mis-citas');
  await expect(page.getByText('Cancelada').first()).toBeVisible();
});
