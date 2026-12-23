import type * as C from '@podocare/contracts';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly issues: { path: string; message: string }[] = [],
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export interface ApiClientOptions {
  baseUrl: string;
  platform: 'web' | 'mobile';
  /** Solo móvil: almacén seguro del token de renovación. En web lo guarda una cookie httpOnly. */
  refreshStore?: { get(): Promise<string | null>; set(token: string | null): Promise<void> };
  /** La sesión ya no se puede renovar. */
  onSessionExpired?: () => void;
  fetch?: typeof fetch;
}

type Query = Record<string, string | number | boolean | null | undefined>;

export function createApiClient(options: ApiClientOptions) {
  const doFetch: typeof fetch = options.fetch ?? ((...args) => fetch(...args));
  let accessToken: string | null = null;
  let refreshing: Promise<C.AuthResponse | null> | null = null;

  async function raw(method: string, path: string, body?: unknown, query?: Query) {
    const params = Object.entries(query ?? {}).filter(
      ([, v]) => v !== undefined && v !== null && v !== '',
    );
    const qs = params
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
      .join('&');
    const headers: Record<string, string> = { 'X-Client-Platform': options.platform };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
    try {
      return await doFetch(`${options.baseUrl}${path}${qs ? `?${qs}` : ''}`, {
        method,
        headers,
        credentials: options.platform === 'web' ? 'include' : 'omit',
        ...(body !== undefined && { body: JSON.stringify(body) }),
      });
    } catch {
      throw new ApiError(0, 'NETWORK', 'No hay conexión con el servidor. Inténtalo de nuevo.');
    }
  }

  async function parse<T>(res: Response): Promise<T> {
    const text = await res.text();
    let data: unknown = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      /* respuesta sin JSON, por ejemplo de un proxy */
    }
    if (res.ok) return data as T;
    const err = data as Partial<C.ApiErrorBody> | null;
    throw new ApiError(
      res.status,
      err?.code ?? 'UNKNOWN',
      err?.message ?? 'Algo ha fallado. Inténtalo de nuevo.',
      err?.issues,
    );
  }

  async function adopt(auth: C.AuthResponse) {
    accessToken = auth.accessToken;
    if (auth.refreshToken) await options.refreshStore?.set(auth.refreshToken);
    return auth;
  }

  /** Una sola renovación en vuelo: el token rota y dos usos simultáneos parecerían un robo. */
  function refresh(): Promise<C.AuthResponse | null> {
    refreshing ??= (async () => {
      const stored = options.refreshStore ? await options.refreshStore.get() : undefined;
      if (options.refreshStore && !stored) return null;
      const res = await raw('POST', '/auth/refresh', stored ? { refreshToken: stored } : {});
      if (res.status === 401) {
        accessToken = null;
        await options.refreshStore?.set(null);
        return null;
      }
      return adopt(await parse<C.AuthResponse>(res));
    })().finally(() => {
      refreshing = null;
    });
    return refreshing;
  }

  async function request<T>(
    method: string,
    path: string,
    body?: unknown,
    query?: Query,
  ): Promise<T> {
    const hadSession = accessToken !== null;
    let res = await raw(method, path, body, query);
    if (res.status === 401 && hadSession) {
      if (await refresh()) res = await raw(method, path, body, query);
      else options.onSessionExpired?.();
    }
    return parse<T>(res);
  }

  const get = <T>(path: string, query?: object) =>
    request<T>('GET', path, undefined, query as Query);
  const post = <T>(path: string, body: unknown = {}) => request<T>('POST', path, body);
  const patch = <T>(path: string, body: unknown) => request<T>('PATCH', path, body);
  const put = <T>(path: string, body: unknown) => request<T>('PUT', path, body);
  const del = <T = void>(path: string) => request<T>('DELETE', path);

  return {
    auth: {
      /** Recupera la sesión al abrir la aplicación. Devuelve null si no hay. */
      restore: refresh,
      login: async (input: C.LoginInput) => adopt(await post<C.AuthResponse>('/auth/login', input)),
      register: async (input: C.RegisterInput) =>
        adopt(await post<C.AuthResponse>('/auth/register', input)),
      /** En móvil, `pushToken` da de baja el dispositivo para que no reciba avisos de esta cuenta. */
      logout: async (pushToken?: string) => {
        const stored = await options.refreshStore?.get();
        try {
          await post('/auth/logout', {
            ...(stored && { refreshToken: stored }),
            ...(pushToken && { pushToken }),
          });
        } finally {
          accessToken = null;
          await options.refreshStore?.set(null);
        }
      },
      me: () => get<C.SessionUser>('/auth/me'),
      forgotPassword: (email: string) => post<void>('/auth/forgot-password', { email }),
      resetPassword: (token: string, password: string) =>
        post<void>('/auth/reset-password', { token, password }),
      changePassword: async (currentPassword: string, newPassword: string) =>
        adopt(
          await post<C.AuthResponse>('/auth/change-password', { currentPassword, newPassword }),
        ),
      /** Anonimiza la cuenta del paciente y cancela sus citas futuras. */
      deleteAccount: async (password: string) => {
        await post<void>('/auth/delete-account', { password });
        accessToken = null;
        await options.refreshStore?.set(null);
      },
    },
    clinic: {
      get: () => get<C.PublicClinic>('/clinic'),
      settings: () => get<C.ClinicSettings>('/clinic/settings'),
      update: (input: C.UpdateClinicInput) => patch<C.ClinicSettings>('/clinic/settings', input),
      setOpeningHours: (ranges: C.TimeRange[]) =>
        put<C.ClinicSettings>('/clinic/opening-hours', { ranges }),
      addClosure: (input: C.CreateClosureInput) => post<C.Closure>('/clinic/closures', input),
      removeClosure: (id: string) => del(`/clinic/closures/${id}`),
      audit: () => get<C.AuditEntry[]>('/clinic/audit-log'),
    },
    services: {
      /** Públicos y activos. */
      list: () => get<C.Service[]>('/services'),
      listAll: () => get<C.Service[]>('/services/all'),
      create: (input: C.CreateServiceInput) => post<C.Service>('/services', input),
      update: (id: string, input: C.UpdateServiceInput) =>
        patch<C.Service>(`/services/${id}`, input),
    },
    professionals: {
      list: () => get<C.Professional[]>('/professionals'),
      listAll: () => get<C.ProfessionalDetail[]>('/professionals/all'),
      get: (id: string) => get<C.ProfessionalDetail>(`/professionals/${id}`),
      create: (input: C.CreateProfessionalInput) =>
        post<C.ProfessionalDetail>('/professionals', input),
      update: (id: string, input: C.UpdateProfessionalInput) =>
        patch<C.ProfessionalDetail>(`/professionals/${id}`, input),
      setWorkingHours: (id: string, ranges: C.TimeRange[]) =>
        put<C.ProfessionalDetail>(`/professionals/${id}/working-hours`, { ranges }),
      exceptions: (query: { from: string; to: string; professionalId?: string }) =>
        get<C.AvailabilityException[]>('/availability-exceptions', query),
      addException: (id: string, input: C.CreateExceptionInput) =>
        post<C.AvailabilityException>(`/professionals/${id}/exceptions`, input),
      removeException: (id: string) => del(`/availability-exceptions/${id}`),
    },
    /** Con sesión aplica las reglas del rol; sin ella, las de un paciente. */
    availability: (query: C.AvailabilityQuery) =>
      get<C.AvailabilityResponse>(
        accessToken ? '/appointments/availability' : '/availability',
        query,
      ),
    appointments: {
      list: (query: C.AppointmentQuery = {}) =>
        get<C.Paginated<C.Appointment>>('/appointments', query),
      get: (id: string) => get<C.Appointment>(`/appointments/${id}`),
      create: (input: C.CreateAppointmentInput) => post<C.Appointment>('/appointments', input),
      cancel: (id: string, reason?: string) =>
        post<C.Appointment>(`/appointments/${id}/cancel`, { reason }),
      reschedule: (id: string, input: C.RescheduleInput) =>
        post<C.Appointment>(`/appointments/${id}/reschedule`, input),
      complete: (id: string) => post<C.Appointment>(`/appointments/${id}/complete`),
      noShow: (id: string) => post<C.Appointment>(`/appointments/${id}/no-show`),
      /** Anota una devolución ya hecha en la clínica: no mueve dinero. */
      refund: (id: string) => post<C.Appointment>(`/appointments/${id}/refund`),
      recordPayment: (id: string, input: C.RecordPaymentInput) =>
        post<C.Appointment>(`/appointments/${id}/payment`, input),
    },
    patients: {
      list: (query: C.PatientQuery = {}) => get<C.Paginated<C.PatientSummary>>('/patients', query),
      get: (id: string) => get<C.PatientDetail>(`/patients/${id}`),
      create: (input: C.CreatePatientInput) => post<C.PatientDetail>('/patients', input),
      update: (id: string, input: C.UpdatePatientInput) =>
        patch<C.PatientDetail>(`/patients/${id}`, input),
      updateMe: (input: C.UpdateMyProfileInput) => patch<C.SessionUser>('/patients/me', input),
      exportMe: () => get<Record<string, unknown>>('/patients/me/export'),
    },
    staff: {
      list: () => get<C.StaffUser[]>('/staff'),
      create: (input: C.CreateStaffInput) => post<C.StaffUser>('/staff', input),
      update: (id: string, input: C.UpdateStaffInput) => patch<C.StaffUser>(`/staff/${id}`, input),
    },
    notifications: {
      list: () => get<C.NotificationList>('/notifications'),
      markRead: (id: string) => post<void>(`/notifications/${id}/read`),
      markAllRead: () => post<void>('/notifications/read-all'),
      updatePreferences: (input: C.NotificationPreferencesInput) =>
        patch<C.NotificationPreferences>('/notifications/preferences', input),
      registerPushToken: (input: C.PushTokenInput) =>
        post<void>('/notifications/push-tokens', input),
      announce: (input: C.AnnouncementInput) =>
        post<{ recipients: number }>('/notifications/announcements', input),
    },
    stats: { overview: (query: C.StatsQuery) => get<C.StatsOverview>('/stats/overview', query) },
  };
}

export type ApiClient = ReturnType<typeof createApiClient>;
