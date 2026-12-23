import type { Prisma } from '../generated/prisma/client';
import type { Actor } from './access';
import type { Tx } from './prisma.service';

/** Registro de acciones. `meta` nunca debe llevar datos personales, solo identificadores y nombres de campos. */
export const audit = (
  tx: Tx,
  actor: Pick<Actor, 'clinicId' | 'userId'>,
  action: string,
  entity: string,
  entityId?: string,
  meta?: Prisma.InputJsonObject,
) =>
  tx.auditLog.create({
    data: { clinicId: actor.clinicId, actorUserId: actor.userId, action, entity, entityId, meta },
  });
