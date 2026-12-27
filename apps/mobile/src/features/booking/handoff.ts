/** Lo elegido en la reserva. Sin profesional: el primero disponible. */
export interface Draft {
  serviceId?: string;
  professionalId?: string;
  startsAt?: string;
  /** 'taken': la hora se ocupó. 'account': la cuenta se creó, pero la cita no. */
  notice?: 'taken' | 'account';
}
type Handoff = { booked: string } | { draft: Draft };

/**
 * Al iniciar sesión, el navegador cambia las pantallas públicas por las del paciente.
 * Aquí queda anotado con qué debe seguir la persona al otro lado.
 */
let pending: Handoff | null = null;
export const setHandoff = (next: Handoff | null) => {
  pending = next;
};
export function takeHandoff() {
  const next = pending;
  pending = null;
  return next;
}
