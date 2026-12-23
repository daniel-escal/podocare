import { ApiError } from '@podocare/api-client';
import type { AuthResponse, PublicClinic, Role, SessionUser } from '@podocare/contracts';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { api } from './api';

interface Session {
  status: 'loading' | 'ready';
  user: SessionUser | null;
  /** Tras iniciar sesión, registrarse o cambiar la contraseña. */
  signIn: (auth: AuthResponse) => void;
  updateUser: (user: SessionUser) => void;
  signOut: () => Promise<void>;
}
const SessionContext = createContext<Session | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<Session['status']>('loading');
  const [user, setUser] = useState<SessionUser | null>(null);

  // Al salir se vacía la caché: en un ordenador compartido no deben quedar datos de otra persona.
  const clear = useCallback(() => {
    setUser(null);
    queryClient.clear();
  }, [queryClient]);

  useEffect(() => {
    let active = true;
    api.auth
      .restore()
      .then((auth) => active && setUser(auth?.user ?? null))
      .catch(() => undefined)
      .finally(() => active && setStatus('ready'));
    window.addEventListener('podocare:session-expired', clear);
    return () => {
      active = false;
      window.removeEventListener('podocare:session-expired', clear);
    };
  }, [clear]);

  const value = useMemo<Session>(
    () => ({
      status,
      user,
      updateUser: setUser,
      signIn: (auth) => {
        queryClient.clear();
        setUser(auth.user);
      },
      signOut: async () => {
        await api.auth.logout().catch(() => undefined);
        clear();
      },
    }),
    [status, user, queryClient, clear],
  );
  return <SessionContext value={value}>{children}</SessionContext>;
}

export function useSession() {
  const session = use(SessionContext);
  if (!session) throw new Error('Falta SessionProvider');
  return session;
}
/** Para pantallas que ya están dentro de una ruta protegida. */
export function useUser() {
  const { user } = useSession();
  if (!user) throw new Error('Ruta sin proteger');
  return user;
}
export const useClinic = () =>
  useQuery<PublicClinic>({ queryKey: ['clinic'], queryFn: api.clinic.get, staleTime: 5 * 60_000 });
export const homeFor = (role: Role) =>
  role === 'PATIENT' ? '/mis-citas' : role === 'ADMIN' ? '/panel' : '/panel/agenda';
export const errorMessage = (e: unknown) =>
  e instanceof ApiError ? e.message : 'Algo ha fallado. Inténtalo de nuevo.';
