import { LogOut, UserRound } from 'lucide-react';
import { Link, NavLink, Outlet, ScrollRestoration, useLocation, useNavigate } from 'react-router';
import { Brand } from '@/components/Brand';
import { DemoBanner } from '@/components/DemoBanner';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { WaveEdge } from '@/features/portal/Beach';
import { NotificationsMenu } from '@/features/portal/NotificationsMenu';
import { tall } from '@/features/portal/ui';
import { useClinic, useSession } from '@/lib/session';
import { cn } from '@/lib/utils';

const navLink = ({ isActive }: { isActive: boolean }) =>
  cn(
    'inline-flex min-h-11 items-center border-b-3 px-1 outline-none focus-visible:ring-[3px] focus-visible:ring-ring',
    isActive
      ? 'border-action font-semibold'
      : 'border-transparent text-muted-foreground hover:text-foreground',
  );

export default function PortalLayout() {
  const { status, user, signOut } = useSession();
  const clinic = useClinic().data;
  const navigate = useNavigate();
  const isHome = useLocation().pathname === '/';
  const isPatient = user?.role === 'PATIENT';

  async function leave() {
    // Primero se sale de la página protegida para no acabar en «Entrar».
    await navigate('/');
    await signOut();
  }
  const links = (
    <>
      <NavLink to="/reservar" className={navLink}>
        Reservar cita
      </NavLink>
      {isPatient && (
        <NavLink to="/mis-citas" className={navLink}>
          Mis citas
        </NavLink>
      )}
    </>
  );

  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip text-lg">
      <a
        href="#contenido"
        className="sr-only rounded-md bg-card px-4 py-3 focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50"
      >
        Saltar al contenido
      </a>
      <DemoBanner />
      <header>
        <div className="mx-auto flex min-h-16 max-w-5xl items-center gap-2 px-4">
          <Link to="/" aria-label="PodoCare, inicio" className="inline-flex min-h-11 items-center">
            <Brand />
          </Link>
          <nav aria-label="Principal" className="ml-6 hidden gap-6 md:flex">
            {links}
          </nav>
          <div className="ml-auto flex items-center gap-1">
            {isPatient && <NotificationsMenu />}
            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className={cn(tall, 'px-3')} aria-label="Mi cuenta">
                    <UserRound aria-hidden className="size-5" />
                    <span className="hidden max-w-40 truncate sm:inline">{user.firstName}</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="min-w-52">
                  <DropdownMenuLabel className="text-base">
                    {user.firstName} {user.lastName}
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {isPatient ? (
                    <DropdownMenuItem asChild className="min-h-11 text-base">
                      <Link to="/perfil">Mi perfil</Link>
                    </DropdownMenuItem>
                  ) : (
                    <DropdownMenuItem asChild className="min-h-11 text-base">
                      <Link to="/panel">Ir al panel</Link>
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem className="min-h-11 text-base" onSelect={() => void leave()}>
                    <LogOut aria-hidden />
                    Cerrar sesión
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              status === 'ready' && (
                <Button asChild variant="outline" className={cn(tall, 'border-input')}>
                  <Link to="/entrar">Entrar</Link>
                </Button>
              )
            )}
          </div>
        </div>
        <nav aria-label="Principal" className="flex gap-6 px-4 md:hidden">
          {links}
        </nav>
        {!isHome && <WaveEdge />}
      </header>
      <main
        id="contenido"
        tabIndex={-1}
        className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 outline-none"
      >
        <Outlet />
      </main>
      <footer className="mt-10 bg-primary text-primary-foreground">
        <div className="mx-auto flex max-w-5xl flex-col gap-4 px-4 py-10 sm:flex-row sm:justify-between">
          {clinic && (
            <address className="not-italic">
              <p className="font-semibold">{clinic.name}</p>
              <p>
                {clinic.address}, {clinic.postalCode} {clinic.city}
              </p>
              <p>
                <a
                  className="inline-flex min-h-11 items-center underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-primary-foreground"
                  href={`tel:${clinic.phone.replace(/\s/g, '')}`}
                >
                  {clinic.phone}
                </a>
              </p>
            </address>
          )}
          <Link
            to="/privacidad"
            className="inline-flex min-h-11 items-center underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-primary-foreground"
          >
            Privacidad y términos
          </Link>
        </div>
      </footer>
      <ScrollRestoration getKey={(location) => location.pathname} />
    </div>
  );
}
