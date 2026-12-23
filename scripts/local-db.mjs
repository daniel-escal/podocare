// PostgreSQL local sin Docker: binarios portátiles y datos en .data/ (Ctrl+C para parar).
import { existsSync } from 'node:fs';
import path from 'node:path';
import EmbeddedPostgres from 'embedded-postgres';

const databaseDir = path.resolve(import.meta.dirname, '../.data/postgres');
const db = new EmbeddedPostgres({
  databaseDir,
  port: 5433,
  user: 'podocare',
  password: 'podocare_dev',
  persistent: true,
  initdbFlags: ['--encoding=UTF8', '--locale=C'],
  onLog: () => {},
});
const isNew = !existsSync(path.join(databaseDir, 'PG_VERSION'));
if (isNew) await db.initialise();
await db.start();
if (isNew) {
  await db.createDatabase('podocare');
  await db.createDatabase('podocare_test');
}
console.log('PostgreSQL listo en postgresql://localhost:5433 (podocare y podocare_test)');
const stop = async () => {
  await db.stop();
  process.exit(0);
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
setInterval(() => {}, 1 << 30);
