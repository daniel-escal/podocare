import 'reflect-metadata';
import { randomBytes } from 'node:crypto';

// Cada archivo de pruebas tiene su propia base de datos, clonada de la plantilla ya migrada.
export const ADMIN_URL =
  process.env.TEST_DATABASE_ADMIN_URL ??
  'postgresql://podocare:podocare_dev@localhost:5433/postgres';
export const databaseName = `podocare_test_${randomBytes(6).toString('hex')}`;
const url = new URL(ADMIN_URL);
url.pathname = `/${databaseName}`;
Object.assign(process.env, {
  NODE_ENV: 'test',
  DATABASE_URL: url.toString(),
  JWT_SECRET: 'secreto-solo-para-pruebas-automatizadas-0123456789',
  THROTTLE_DISABLED: process.env.THROTTLE_DISABLED ?? 'true',
  EMAIL_PROVIDER: 'mock',
  PUSH_PROVIDER: 'mock',
});
