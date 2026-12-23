import { Prisma } from '../generated/prisma/client';
import type { Tx } from '../common/prisma.service';

/**
 * Orden único de bloqueo en toda la aplicación para evitar interbloqueos:
 * clínica → profesionales (por id) → paciente.
 */
export const lockClinic = (tx: Tx, id: string, mode: 'share' | 'update') =>
  tx.$queryRaw`SELECT id FROM "Clinic" WHERE id = ${id}::uuid ${mode === 'share' ? Prisma.sql`FOR SHARE` : Prisma.sql`FOR UPDATE`}`;

export async function lockProfessionals(tx: Tx, ids: string[]) {
  for (const id of [...new Set(ids)].sort())
    await tx.$queryRaw`SELECT id FROM "Professional" WHERE id = ${id}::uuid FOR UPDATE`;
}
export const lockPatient = (tx: Tx, id: string) =>
  tx.$queryRaw`SELECT id FROM "Patient" WHERE id = ${id}::uuid FOR UPDATE`;
