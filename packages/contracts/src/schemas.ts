import { z } from 'zod';
import { APPOINTMENT_STATUSES, MANUAL_PAYMENT_METHODS } from './enums';

const id = z.uuid();
const text = (max: number) => z.string().trim().min(1, 'Campo obligatorio').max(max);
const optionalText = (max: number) => z.string().trim().max(max).nullish();
export const isoDate = z.iso.date();
export const isoInstant = z.iso.datetime({ offset: true });
const email = z.string().trim().toLowerCase().pipe(z.email('Correo no válido').max(254));
const phone = z
  .string()
  .trim()
  .regex(/^\+?[0-9 ]{9,16}$/, 'Teléfono no válido');
export const passwordSchema = z
  .string()
  .min(10, 'Usa al menos 10 caracteres')
  .max(128, 'Demasiado larga');

// Autenticación
export const registerSchema = z.object({
  firstName: text(60),
  lastName: text(90),
  email,
  phone,
  password: passwordSchema,
  acceptTerms: z.literal(true, 'Debes aceptar los términos y la política de privacidad'),
});
export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Escribe tu contraseña').max(128),
});
export const refreshSchema = z.object({ refreshToken: z.string().max(200).optional() });
export const logoutSchema = refreshSchema.extend({
  /** Dispositivo que deja de recibir avisos al salir. */
  pushToken: z.string().max(200).optional(),
});
export const forgotPasswordSchema = z.object({ email });
export const resetPasswordSchema = z.object({
  token: z.string().min(20).max(200),
  password: passwordSchema,
});
export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(128),
  newPassword: passwordSchema,
});
export const deleteAccountSchema = z.object({ password: z.string().min(1).max(128) });

// Citas
export const availabilityQuerySchema = z
  .object({
    serviceId: id,
    professionalId: id.optional(),
    from: isoDate,
    to: isoDate,
    excludeAppointmentId: id.optional(),
  })
  .refine((q) => q.from <= q.to, 'El rango de fechas no es válido')
  .refine(
    (q) => Date.parse(q.to) - Date.parse(q.from) <= 42 * 86_400_000,
    'El rango máximo es de 42 días',
  );
export const createAppointmentSchema = z.object({
  serviceId: id,
  /** Sin profesional: primero disponible. */
  professionalId: id.nullish(),
  startsAt: isoInstant,
  /** Solo para el personal, que reserva en nombre de un paciente. */
  patientId: id.optional(),
});
export const rescheduleSchema = z.object({ startsAt: isoInstant, professionalId: id.optional() });
export const cancelSchema = z.object({ reason: optionalText(200) });
export const appointmentQuerySchema = z.object({
  from: isoInstant.optional(),
  to: isoInstant.optional(),
  professionalId: id.optional(),
  patientId: id.optional(),
  status: z.enum(APPOINTMENT_STATUSES).optional(),
  order: z.enum(['asc', 'desc']).default('asc'),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(500).default(100),
});
export const recordPaymentSchema = z.object({ method: z.enum(MANUAL_PAYMENT_METHODS) });

// Pacientes
export const createPatientSchema = z.object({
  firstName: text(60),
  lastName: text(90),
  email: email.nullish(),
  phone,
  adminNotes: optionalText(1000),
});
export const updatePatientSchema = createPatientSchema.partial();
export const updateMyProfileSchema = z
  .object({ firstName: text(60), lastName: text(90), phone })
  .partial();
export const patientQuerySchema = z.object({
  search: z.string().trim().max(80).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

// Horarios: minutos desde medianoche en hora local de la clínica. Un descanso es el hueco entre dos tramos.
export const timeRangeSchema = z
  .object({
    weekday: z.number().int().min(1).max(7),
    startMinute: z.number().int().min(0).max(1439),
    endMinute: z.number().int().min(1).max(1440),
  })
  .refine((r) => r.startMinute < r.endMinute, 'La hora de fin debe ser posterior a la de inicio');
export const weeklyHoursSchema = z
  .object({ ranges: z.array(timeRangeSchema).max(42) })
  .refine(({ ranges }) => {
    const sorted = [...ranges].sort(
      (a, b) => a.weekday - b.weekday || a.startMinute - b.startMinute,
    );
    return sorted.every((r, i) => {
      const prev = sorted[i - 1];
      return !prev || prev.weekday !== r.weekday || prev.endMinute <= r.startMinute;
    });
  }, 'Hay tramos que se solapan');
export const createExceptionSchema = z
  .object({
    startsAt: isoInstant,
    endsAt: isoInstant,
    kind: z.enum(['BLOCK', 'VACATION']).default('BLOCK'),
    reason: optionalText(120),
  })
  .refine(
    (e) => Date.parse(e.startsAt) < Date.parse(e.endsAt),
    'El fin debe ser posterior al inicio',
  );
export const createClosureSchema = z
  .object({ startDate: isoDate, endDate: isoDate, reason: text(120) })
  .refine((c) => c.startDate <= c.endDate, 'La fecha final no puede ser anterior a la inicial');

// Profesionales, servicios, equipo
export const createProfessionalSchema = z.object({
  firstName: text(60),
  lastName: text(90),
  title: text(80),
  licenseNumber: optionalText(30),
  bio: optionalText(500),
  color: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/)
    .default('#134B50'),
  canManageAvailability: z.boolean().default(true),
  serviceIds: z.array(id).max(100).default([]),
});
export const updateProfessionalSchema = z
  .object({
    firstName: text(60),
    lastName: text(90),
    title: text(80),
    licenseNumber: optionalText(30),
    bio: optionalText(500),
    color: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
    canManageAvailability: z.boolean(),
    serviceIds: z.array(id).max(100),
    isActive: z.boolean(),
  })
  .partial();
const serviceFields = {
  name: text(100),
  description: z.string().trim().max(1000),
  durationMinutes: z.number().int().min(5).max(480),
  bufferMinutes: z.number().int().min(0).max(120),
  priceCents: z.number().int().min(0).max(1_000_000),
  preparation: optionalText(1000),
  professionalIds: z.array(id).max(100),
};
export const createServiceSchema = z.object({
  ...serviceFields,
  bufferMinutes: serviceFields.bufferMinutes.default(0),
  professionalIds: serviceFields.professionalIds.default([]),
});
export const updateServiceSchema = z.object({ ...serviceFields, isActive: z.boolean() }).partial();
export const createStaffSchema = z
  .object({
    email,
    password: passwordSchema,
    firstName: text(60),
    lastName: text(90),
    role: z.enum(['PODIATRIST', 'RECEPTIONIST', 'ADMIN']),
    /** Ficha profesional que se vincula a la cuenta. Obligatoria para PODIATRIST. */
    professionalId: id.nullish(),
  })
  .refine((s) => s.role !== 'PODIATRIST' || !!s.professionalId, {
    message: 'Elige la ficha profesional',
    path: ['professionalId'],
  });
export const updateStaffSchema = z
  .object({
    firstName: text(60),
    lastName: text(90),
    role: z.enum(['PODIATRIST', 'RECEPTIONIST', 'ADMIN']),
    isActive: z.boolean(),
  })
  .partial();

// Clínica
export const updateClinicSchema = z
  .object({
    name: text(120),
    address: text(200),
    city: text(80),
    postalCode: text(12),
    phone,
    email,
    slotIntervalMinutes: z.number().int().min(5).max(120),
    minNoticeMinutes: z.number().int().min(0).max(20_160),
    maxAdvanceDays: z.number().int().min(1).max(365),
    cancellationNoticeHours: z.number().int().min(0).max(336),
    rescheduleNoticeHours: z.number().int().min(0).max(336),
    maxActiveAppointments: z.number().int().min(1).max(50),
    reminderHoursBefore: z.number().int().min(1).max(168),
    emailEnabled: z.boolean(),
    pushEnabled: z.boolean(),
    remindersEnabled: z.boolean(),
  })
  .partial();

// Notificaciones y estadísticas
export const notificationPreferencesSchema = z
  .object({
    emailEnabled: z.boolean(),
    pushEnabled: z.boolean(),
    remindersEnabled: z.boolean(),
    announcementsEnabled: z.boolean(),
  })
  .partial();
export const pushTokenSchema = z.object({
  token: z
    .string()
    .regex(/^Expo(nent)?PushToken\[.+\]$/)
    .max(200),
  platform: z.enum(['ios', 'android']),
});
export const announcementSchema = z.object({ title: text(100), body: text(500) });
export const statsQuerySchema = z
  .object({ from: isoDate, to: isoDate, professionalId: id.optional() })
  .refine((q) => q.from <= q.to, 'El rango de fechas no es válido')
  .refine(
    (q) => Date.parse(q.to) - Date.parse(q.from) <= 366 * 86_400_000,
    'El rango máximo es de un año',
  );

export type RegisterInput = z.input<typeof registerSchema>;
export type LoginInput = z.input<typeof loginSchema>;
export type AvailabilityQuery = z.input<typeof availabilityQuerySchema>;
export type CreateAppointmentInput = z.input<typeof createAppointmentSchema>;
export type RescheduleInput = z.input<typeof rescheduleSchema>;
export type AppointmentQuery = z.input<typeof appointmentQuerySchema>;
export type CreatePatientInput = z.input<typeof createPatientSchema>;
export type UpdatePatientInput = z.input<typeof updatePatientSchema>;
export type UpdateMyProfileInput = z.input<typeof updateMyProfileSchema>;
export type PatientQuery = z.input<typeof patientQuerySchema>;
export type TimeRange = z.infer<typeof timeRangeSchema>;
export type CreateExceptionInput = z.input<typeof createExceptionSchema>;
export type CreateClosureInput = z.input<typeof createClosureSchema>;
export type CreateProfessionalInput = z.input<typeof createProfessionalSchema>;
export type UpdateProfessionalInput = z.input<typeof updateProfessionalSchema>;
export type CreateServiceInput = z.input<typeof createServiceSchema>;
export type UpdateServiceInput = z.input<typeof updateServiceSchema>;
export type CreateStaffInput = z.input<typeof createStaffSchema>;
export type UpdateStaffInput = z.input<typeof updateStaffSchema>;
export type UpdateClinicInput = z.input<typeof updateClinicSchema>;
export type NotificationPreferencesInput = z.input<typeof notificationPreferencesSchema>;
export type PushTokenInput = z.input<typeof pushTokenSchema>;
export type AnnouncementInput = z.input<typeof announcementSchema>;
export type StatsQuery = z.input<typeof statsQuerySchema>;
export type RecordPaymentInput = z.input<typeof recordPaymentSchema>;
