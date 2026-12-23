import type {
  AppointmentStatus,
  NotificationType,
  PaymentMethod,
  PaymentStatus,
  Role,
} from './enums';
import type { TimeRange } from './schemas';

/** Las fechas viajan como instantes ISO 8601 en UTC; se pintan en `clinic.timezone`. */
export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}
export interface ApiErrorBody {
  statusCode: number;
  code: string;
  message: string;
  issues?: { path: string; message: string }[];
}

export interface NotificationPreferences {
  emailEnabled: boolean;
  pushEnabled: boolean;
  remindersEnabled: boolean;
  announcementsEnabled: boolean;
}
export interface SessionUser {
  id: string;
  email: string;
  role: Role;
  firstName: string;
  lastName: string;
  phone: string | null;
  patientId: string | null;
  professionalId: string | null;
  canManageAvailability: boolean;
  preferences: NotificationPreferences;
}
/** `refreshToken` solo llega a clientes móviles; en web viaja en una cookie httpOnly. */
export interface AuthResponse {
  accessToken: string;
  expiresIn: number;
  refreshToken?: string;
  user: SessionUser;
}

export interface PublicClinic {
  id: string;
  name: string;
  timezone: string;
  address: string;
  city: string;
  postalCode: string;
  phone: string;
  email: string;
  maxAdvanceDays: number;
  minNoticeMinutes: number;
  cancellationNoticeHours: number;
  rescheduleNoticeHours: number;
  openingHours: TimeRange[];
  closures: Closure[];
}
export interface ClinicSettings extends PublicClinic {
  slotIntervalMinutes: number;
  maxActiveAppointments: number;
  reminderHoursBefore: number;
  emailEnabled: boolean;
  pushEnabled: boolean;
  remindersEnabled: boolean;
}
export interface Closure {
  id: string;
  startDate: string;
  endDate: string;
  reason: string;
}

export interface Service {
  id: string;
  name: string;
  description: string;
  durationMinutes: number;
  bufferMinutes: number;
  priceCents: number;
  preparation: string | null;
  isActive: boolean;
  professionalIds: string[];
}
export interface Professional {
  id: string;
  firstName: string;
  lastName: string;
  title: string;
  bio: string | null;
  color: string;
  isActive: boolean;
  serviceIds: string[];
}
export interface ProfessionalDetail extends Professional {
  licenseNumber: string | null;
  canManageAvailability: boolean;
  userId: string | null;
  workingHours: TimeRange[];
}
export interface AvailabilityException {
  id: string;
  professionalId: string;
  startsAt: string;
  endsAt: string;
  kind: 'BLOCK' | 'VACATION';
  reason: string | null;
}

export interface AvailabilitySlot {
  startsAt: string;
  endsAt: string;
  professionalIds: string[];
}
export interface AvailabilityDay {
  date: string;
  slots: AvailabilitySlot[];
}
export interface AvailabilityResponse {
  timezone: string;
  days: AvailabilityDay[];
}

export interface PaymentInfo {
  status: PaymentStatus;
  amountCents: number;
  method: PaymentMethod | null;
  paidAt: string | null;
}
export interface Appointment {
  id: string;
  startsAt: string;
  endsAt: string;
  status: AppointmentStatus;
  priceCents: number;
  durationMinutes: number;
  service: { id: string; name: string; preparation: string | null };
  professional: { id: string; firstName: string; lastName: string; title: string; color: string };
  patient: { id: string; firstName: string; lastName: string; phone: string };
  payment: PaymentInfo | null;
  cancelReason: string | null;
  cancelledAt: string | null;
  createdAt: string;
  /** Calculado en el servidor para quien consulta: rol, estado y política de la clínica. */
  permissions: {
    canCancel: boolean;
    canReschedule: boolean;
    canComplete: boolean;
    canMarkNoShow: boolean;
    canRecordPayment: boolean;
    canRefund: boolean;
  };
}

export interface PatientSummary {
  id: string;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string;
  createdAt: string;
  hasAccount: boolean;
  appointmentCount: number;
  lastVisitAt: string | null;
  nextAppointmentAt: string | null;
}
/** `adminNotes` es null para podología: son notas administrativas. */
export interface PatientDetail extends PatientSummary {
  adminNotes: string | null;
  noShowCount: number;
  cancelledCount: number;
}

export interface StaffUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: Role;
  isActive: boolean;
  professionalId: string | null;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  appointmentId: string | null;
  createdAt: string;
  readAt: string | null;
}
export interface NotificationList {
  items: AppNotification[];
  unread: number;
}

export interface AuditEntry {
  id: string;
  action: string;
  entity: string;
  entityId: string | null;
  actorName: string | null;
  createdAt: string;
  meta: Record<string, unknown> | null;
}

export interface StatsOverview {
  today: { total: number; confirmed: number; completed: number };
  upcoming: number;
  patients: { total: number; newInRange: number };
  /** Todo lo que sigue se calcula sobre citas con inicio dentro del rango. */
  range: {
    appointments: number;
    completed: number;
    cancelled: number;
    noShow: number;
    cancellationRate: number;
    noShowRate: number;
    /** Suma de citas confirmadas y completadas. */
    estimatedRevenueCents: number;
    collectedCents: number;
  };
  daily: { date: string; appointments: number; cancelled: number; revenueCents: number }[];
  monthly: { month: string; appointments: number; revenueCents: number }[];
  byService: { serviceId: string; name: string; appointments: number; revenueCents: number }[];
  byProfessional: {
    professionalId: string;
    name: string;
    color: string;
    appointments: number;
    completed: number;
    noShow: number;
    bookedMinutes: number;
    revenueCents: number;
  }[];
}
