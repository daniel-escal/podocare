import { execSync } from 'node:child_process';
import { Client } from 'pg';

const ADMIN_URL =
  process.env.TEST_DATABASE_ADMIN_URL ??
  'postgresql://podocare:podocare_dev@localhost:5433/postgres';
export const TEMPLATE = 'podocare_test_template';

export default async function setup() {
  const client = new Client({ connectionString: ADMIN_URL });
  await client.connect();
  // Restos de ejecuciones interrumpidas; solo bases con el prefijo de pruebas.
  const { rows } = await client.query<{ datname: string }>(
    `SELECT datname FROM pg_database WHERE datname LIKE 'podocare\\_test\\_%'`,
  );
  for (const { datname } of rows)
    await client.query(`DROP DATABASE IF EXISTS "${datname}" WITH (FORCE)`);
  await client.query(`CREATE DATABASE "${TEMPLATE}"`);
  await client.end();
  const url = new URL(ADMIN_URL);
  url.pathname = `/${TEMPLATE}`;
  execSync('npx prisma migrate deploy', {
    env: { ...process.env, DATABASE_URL: url.toString() },
    stdio: 'pipe',
  });
}
