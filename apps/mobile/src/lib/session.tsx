import type { AuthResponse, Role, SessionUser } from '@podocare/contracts';
import { useQueryClient } from '@tanstack/react-query';
import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { api, isOffline, onSessionExpired } from './api';
import { registeredPushToken } from './push';

interface Session {
  status: 'loading' | 'offline' | 'ready';
  user: SessionUser | null;
  signIn: (auth: AuthResponse) => void;
  updateUser: (user: SessionUser) => void;
  signOut: () => Promise<void>;
  /** Tras borrar la cuenta: la sesión ya no existe en el servidor. */
  forget: () => void;
  retry: () => void;
}
const SessionContext = createContext<Session | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<Session['status']>('loading');
  const [user, setUser] = useState<SessionUser | null>(null);
  const [attempt, setAttempt] = useState(0);

  const forget = useCallback(() => {
    setUser(null);
    queryClient.clear();
  }, [queryClient]);

  useEffect(() => onSessionExpired(forget), [forget]);

  useEffect(() => {
    let active = true;
    api.auth
      .restore()
      .then((auth) => {
        if (!active) return;
        setUser(auth?.user ?? null);
        setStatus('ready');
      })
      .catch((e: unknown) => active && setStatus(isOffline(e) ? 'offline' : 'ready'));
    return () => {
      active = false;
    };
  }, [attempt]);

  const value = useMemo<Session>(
    () => ({
      status,
      user,
      updateUser: setUser,
      forget,
      retry: () => {
        setStatus('loading');
        setAttempt((n) => n + 1);
      },
      signIn: (auth) => {
        queryClient.clear();
        setUser(auth.user);
      },
      signOut: async () => {
        await api.auth.logout(registeredPushToken()).catch(() => undefined);
        forget();
      },
    }),
    [status, user, forget, queryClient],
  );
  return <SessionContext value={value}>{children}</SessionContext>;
}

export function useSession() {
  const session = use(SessionContext);
  if (!session) throw new Error('Falta SessionProvider');
  return session;
}
/** Para pantallas dentro de una ruta protegida. Al cerrar sesión puede pintarse una vez más sin usuario. */
export function useUser(): SessionUser {
  const { user } = useSession();
  return user ?? NOBODY;
}
export const isStaff = (role: Role) => role !== 'PATIENT';

const NOBODY: SessionUser = {
  id: '',
  email: '',
  role: 'PATIENT',
  firstName: '',
  lastName: '',
  phone: null,
  patientId: null,
  professionalId: null,
  canManageAvailability: false,
  preferences: {
    emailEnabled: false,
    pushEnabled: false,
    remindersEnabled: false,
    announcementsEnabled: false,
  },
};
