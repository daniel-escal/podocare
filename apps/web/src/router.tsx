import type { Role } from '@podocare/contracts';
import { createBrowserRouter, Navigate, Outlet, useLocation } from 'react-router';
import { homeFor, useSession } from './lib/session';

function PageLoading() {
  return (
    <div className="grid min-h-dvh place-items-center text-sm text-muted-foreground" role="status">
      Cargando…
    </div>
  );
}
/** Solo comodidad de navegación: quien decide el acceso es la API. */
function RequireRole({ roles }: { roles: Role[] }) {
  const { status, user } = useSession();
  const { pathname } = useLocation();
  if (status === 'loading') return <PageLoading />;
  if (!user) return <Navigate to="/entrar" replace state={{ from: pathname }} />;
  if (!roles.includes(user.role)) return <Navigate to={homeFor(user.role)} replace />;
  return <Outlet />;
}
const page = (load: () => Promise<{ default: React.ComponentType }>) => async () => ({
  Component: (await load()).default,
});

export const router = createBrowserRouter([
  {
    HydrateFallback: PageLoading,
    children: [
      {
        lazy: page(() => import('./pages/portal/PortalLayout')),
        children: [
          { index: true, lazy: page(() => import('./pages/portal/HomePage')) },
          { path: 'reservar', lazy: page(() => import('./pages/portal/BookingPage')) },
          { path: 'privacidad', lazy: page(() => import('./pages/portal/PrivacyPage')) },
          {
            element: <RequireRole roles={['PATIENT']} />,
            children: [
              { path: 'mis-citas', lazy: page(() => import('./pages/portal/MyAppointmentsPage')) },
              { path: 'perfil', lazy: page(() => import('./pages/portal/ProfilePage')) },
            ],
          },
        ],
      },
      { path: 'entrar', lazy: page(() => import('./pages/auth/LoginPage')) },
      { path: 'registro', lazy: page(() => import('./pages/auth/RegisterPage')) },
      { path: 'recuperar', lazy: page(() => import('./pages/auth/ForgotPasswordPage')) },
      { path: 'restablecer', lazy: page(() => import('./pages/auth/ResetPasswordPage')) },
      {
        path: 'panel',
        element: <RequireRole roles={['ADMIN', 'RECEPTIONIST', 'PODIATRIST']} />,
        children: [
          {
            lazy: page(() => import('./pages/admin/AdminLayout')),
            children: [
              { path: 'agenda', lazy: page(() => import('./pages/admin/CalendarPage')) },
              { path: 'pacientes', lazy: page(() => import('./pages/admin/PatientsPage')) },
              { path: 'pacientes/:id', lazy: page(() => import('./pages/admin/PatientPage')) },
              {
                element: <RequireRole roles={['ADMIN']} />,
                children: [
                  { index: true, lazy: page(() => import('./pages/admin/DashboardPage')) },
                  {
                    path: 'profesionales',
                    lazy: page(() => import('./pages/admin/ProfessionalsPage')),
                  },
                  {
                    path: 'profesionales/:id',
                    lazy: page(() => import('./pages/admin/ProfessionalPage')),
                  },
                  { path: 'servicios', lazy: page(() => import('./pages/admin/ServicesPage')) },
                  { path: 'equipo', lazy: page(() => import('./pages/admin/StaffPage')) },
                  { path: 'ajustes', lazy: page(() => import('./pages/admin/SettingsPage')) },
                ],
              },
            ],
          },
        ],
      },
      { path: '*', lazy: page(() => import('./pages/NotFoundPage')) },
    ],
  },
]);
