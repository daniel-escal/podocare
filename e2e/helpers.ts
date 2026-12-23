import { expect, type Page } from '@playwright/test';

export const PASSWORD = 'PodoCare-demo-2026';
export async function signIn(page: Page, user: string, lands: RegExp) {
  await page.goto('/entrar');
  await page.getByLabel('Correo').fill(`${user}@podocare.test`);
  await page.getByLabel('Contraseña', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page).toHaveURL(lands);
}
export const unique = () => Date.now().toString(36);
