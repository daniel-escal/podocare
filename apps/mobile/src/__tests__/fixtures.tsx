import type {
  Appointment,
  AuthResponse,
  PublicClinic,
  Role,
  Service,
  SessionUser,
} from '@podocare/contracts';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { api } from '@/lib/api';
import { SessionProvider } from '@/lib/session';

export const clinic: PublicClinic = {
  id: 'c1',
  name: 'Clínica PodoCare',
  timezone: 'Europe/Madrid',
  address: 'Calle de la Demostración, 12',
  city: 'Valencia',
  postalCode: '46000',
  phone: '960 000 000',
  email: 'hola@podocare.test',
  maxAdvanceDays: 30,
  minNoticeMinutes: 120,
  cancellationNoticeHours: 24,
  rescheduleNoticeHours: 24,
  openingHours: [],
  closures: [],
};
export const service: Service = {
  id: 's1',
  name: 'Quiropodia',
  description: 'Cuidado de uñas y durezas.',
  durationMinutes: 45,
  bufferMinutes: 5,
  priceCents: 3500,
  preparation: 'Ven sin esmalte.',
  isActive: true,
  professionalIds: ['p1'],
};
export const user = (role: Role): SessionUser => ({
  id: 'u1',
  email: 'demo@podocare.test',
  role,
  firstName: 'Lucía',
  lastName: 'Demo',
  phone: '600 000 000',
  patientId: role === 'PATIENT' ? 'pa1' : null,
  professionalId: role === 'PODIATRIST' ? 'p1' : null,
  canManageAvailability: role === 'PODIATRIST',
  preferences: {
    emailEnabled: true,
    pushEnabled: true,
    remindersEnabled: true,
    announcementsEnabled: false,
  },
});
export const appointment = (
  permissions: Partial<Appointment['permissions']> = {},
): Appointment => ({
  id: 'a1',
  startsAt: new Date(Date.now() + 3 * 86_400_000).toISOString(),
  endsAt: new Date(Date.now() + 3 * 86_400_000 + 2_700_000).toISOString(),
  status: 'CONFIRMED',
  priceCents: 3500,
  durationMinutes: 45,
  service: { id: 's1', name: 'Quiropodia', preparation: 'Ven sin esmalte.' },
  professional: {
    id: 'p1',
    firstName: 'Marta',
    lastName: 'Demo',
    title: 'Podóloga',
    color: '#134B50',
  },
  patient: { id: 'pa1', firstName: 'Lucía', lastName: 'Demo', phone: '600 000 000' },
  payment: null,
  cancelReason: null,
  cancelledAt: null,
  createdAt: new Date().toISOString(),
  permissions: {
    canCancel: false,
    canReschedule: false,
    canComplete: false,
    canMarkNoShow: false,
    canRecordPayment: false,
    canRefund: false,
    ...permissions,
  },
});

export function mockSession(role: Role | null) {
  const auth: AuthResponse | null = role
    ? { accessToken: 't', expiresIn: 900, user: user(role) }
    : null;
  jest.spyOn(api.auth, 'restore').mockResolvedValue(auth);
}

export function Providers({ children }: { children: ReactNode }) {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Infinity },
      mutations: { gcTime: Infinity },
    },
  });
  return (
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 390, height: 844 },
        insets: { top: 0, left: 0, right: 0, bottom: 0 },
      }}
    >
      <QueryClientProvider client={client}>
        <SessionProvider>{children}</SessionProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
