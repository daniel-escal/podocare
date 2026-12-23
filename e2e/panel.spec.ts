import { expect, test } from '@playwright/test';
import { PASSWORD, signIn, unique } from './helpers';

test('administración configura servicio, profesional, horario, cuenta, cierre y avisos', async ({
  page,
  browser,
}) => {
  const id = unique();
  await signIn(page, 'admin', /panel$/);

  await page.goto('/panel/profesionales');
  await page.getByRole('button', { name: 'Nuevo profesional' }).click();
  await page.getByLabel('Nombre', { exact: true }).fill('Olga');
  await page.getByLabel('Apellidos').fill(`Prueba ${id}`);
  await page.getByLabel(/Título|Puesto|Especialidad/).fill('Podóloga');
  await page.getByRole('dialog').locator('button[type=submit]').click();
  await expect(page.getByText('Profesional creado')).toBeVisible();
  await expect(page).toHaveURL(/profesionales\/./);
  await page.getByRole('button', { name: 'Añadir tramo el martes' }).click();
  await page.getByLabel('Martes, tramo 1: inicio').fill('09:00');
  await page.getByLabel('Martes, tramo 1: fin').fill('12:00');
  await page.getByRole('button', { name: /Guardar horario/ }).click();
  await expect(page.getByText('Horario guardado')).toBeVisible();

  await page.goto('/panel/servicios');
  await page.getByRole('button', { name: 'Nuevo servicio' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Nombre', { exact: true }).fill(`Revisión ${id}`);
  await dialog.getByLabel('Descripción').fill('Servicio creado por una prueba automática');
  await dialog.getByLabel('Duración (min)').fill('30');
  await dialog.getByLabel('Precio (€)').fill('12,50');
  await dialog.getByLabel(`Olga Prueba ${id}`).check();
  await dialog.locator('button[type=submit]').click();
  await expect(page.getByText('Servicio creado')).toBeVisible();
  await expect(page.getByRole('row', { name: new RegExp(id) })).toContainText('12,50');

  await page.goto('/panel/equipo');
  await page.getByRole('button', { name: 'Nueva cuenta' }).click();
  await dialog.getByLabel('Nombre', { exact: true }).fill('Olga');
  await dialog.getByLabel('Apellidos').fill(`Prueba ${id}`);
  await dialog.getByLabel('Correo').fill(`olga.${id}@podocare.test`);
  await dialog.getByLabel('Contraseña inicial').fill(PASSWORD);
  await dialog.getByLabel('Rol').selectOption('PODIATRIST');
  await dialog.getByLabel('Ficha profesional').selectOption({ label: `Olga Prueba ${id}` });
  await dialog.getByRole('button', { name: 'Crear cuenta' }).click();
  await expect(page.getByText('Cuenta creada')).toBeVisible();

  // La cuenta nueva entra y bloquea su propio horario
  const own = await (await browser.newContext({ baseURL: 'http://localhost:5180' })).newPage();
  await signIn(own, `olga.${id}`, /panel\/agenda/);
  await expect(own.getByRole('button', { name: 'Bloquear horario' })).toBeVisible();
  await expect(own.getByRole('button', { name: 'Nueva cita' })).toHaveCount(0);
  await own.goto('/panel/equipo');
  await expect(own).toHaveURL(/panel\/agenda/);

  await page.goto('/panel/ajustes');
  await page.getByRole('tab', { name: 'Cierres y festivos' }).click();
  await page.getByLabel('Desde').fill('2027-08-14');
  await page.getByLabel('Hasta').fill('2027-08-16');
  await page.getByLabel('Motivo').fill(`Cierre ${id}`);
  await page.getByRole('button', { name: 'Añadir cierre' }).click();
  const closure = page.getByRole('listitem').filter({ hasText: `Cierre ${id}` });
  await closure.getByRole('button', { name: /Quitar cierre/ }).click();
  await page
    .getByRole('alertdialog')
    .or(page.getByRole('dialog'))
    .getByRole('button', { name: 'Quitar cierre' })
    .click();
  await expect(closure).toHaveCount(0);

  await page.getByRole('tab', { name: 'Reservas' }).click();
  await page.getByRole('button', { name: 'Guardar reglas' }).click();
  await expect(page.getByText('Reglas guardadas')).toBeVisible();

  await page.getByRole('tab', { name: 'Avisos' }).click();
  await page.getByLabel('Título').fill(`Aviso ${id}`);
  await page.getByLabel('Mensaje').fill('Mensaje de prueba');
  await page.getByRole('button', { name: 'Revisar y enviar' }).click();
  await page.getByRole('button', { name: 'Enviar aviso' }).click();
  await expect(page.getByText(/Aviso enviado a \d+/)).toBeVisible();

  await page.getByRole('tab', { name: 'Actividad' }).click();
  await expect(page.getByText(/Elena Soriano/).first()).toBeVisible();
});
