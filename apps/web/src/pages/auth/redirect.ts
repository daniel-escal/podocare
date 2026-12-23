import type { Role } from '@podocare/contracts';
import { homeFor } from '@/lib/session';

/** Solo rutas internas: una sola «/» inicial, sin barras invertidas ni espacios o saltos. */
export function safeFrom(state: unknown): string | null {
  const from = (state as { from?: unknown } | null)?.from;
  if (typeof from !== 'string' || !/^\/(?!\/)[^\\\s]*$/.test(from)) return null;
  return from;
}
export const redirectTarget = (state: unknown, role: Role) => safeFrom(state) ?? homeFor(role);
