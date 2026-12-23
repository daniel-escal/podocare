export const ROLES = ['PATIENT', 'PODIATRIST', 'RECEPTIONIST', 'ADMIN'] as const;
export type Role = (typeof ROLES)[number];

export const APPOINTMENT_STATUSES = ['CONFIRMED', 'COMPLETED', 'CANCELLED', 'NO_SHOW'] as const;
export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number];

export const PAYMENT_STATUSES = ['PENDING', 'PAID', 'REFUNDED'] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

/** Métodos que registra el personal. ONLINE queda reservado para la futura pasarela. */
export const MANUAL_PAYMENT_METHODS = ['CASH', 'CARD_TERMINAL', 'BANK_TRANSFER', 'BIZUM'] as const;
export type PaymentMethod = (typeof MANUAL_PAYMENT_METHODS)[number] | 'ONLINE';

export const NOTIFICATION_TYPES = [
  'APPOINTMENT_CONFIRMED',
  'APPOINTMENT_CANCELLED',
  'APPOINTMENT_RESCHEDULED',
  'APPOINTMENT_REMINDER',
  'ANNOUNCEMENT',
] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export const APPOINTMENT_STATUS_LABEL: Record<AppointmentStatus, string> = {
  CONFIRMED: 'Confirmada',
  COMPLETED: 'Completada',
  CANCELLED: 'Cancelada',
  NO_SHOW: 'No asistió',
};
export const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = {
  PENDING: 'Pendiente',
  PAID: 'Pagado',
  REFUNDED: 'Devuelto',
};
export const PAYMENT_METHOD_LABEL: Record<PaymentMethod, string> = {
  CASH: 'Efectivo',
  CARD_TERMINAL: 'Tarjeta (datáfono)',
  BANK_TRANSFER: 'Transferencia',
  BIZUM: 'Bizum',
  ONLINE: 'Pago online',
};
export const ROLE_LABEL: Record<Role, string> = {
  PATIENT: 'Paciente',
  PODIATRIST: 'Podología',
  RECEPTIONIST: 'Recepción',
  ADMIN: 'Administración',
};
/** Índice 1-7 según ISO 8601: 1 = lunes. */
export const WEEKDAY_LABEL = [
  '',
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
  'Sábado',
  'Domingo',
] as const;
