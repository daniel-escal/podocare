import type { Role } from '@podocare/contracts';
import {
  BarChart3,
  CalendarDays,
  Settings,
  Stethoscope,
  Tags,
  UserCog,
  Users,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  roles: Role[];
}
const STAFF: Role[] = ['ADMIN', 'RECEPTIONIST', 'PODIATRIST'];

export const NAV: NavItem[] = [
  { to: '/panel', label: 'Resumen', icon: BarChart3, roles: ['ADMIN'] },
  { to: '/panel/agenda', label: 'Agenda', icon: CalendarDays, roles: STAFF },
  { to: '/panel/pacientes', label: 'Pacientes', icon: Users, roles: STAFF },
  { to: '/panel/profesionales', label: 'Profesionales', icon: Stethoscope, roles: ['ADMIN'] },
  { to: '/panel/servicios', label: 'Servicios', icon: Tags, roles: ['ADMIN'] },
  { to: '/panel/equipo', label: 'Equipo', icon: UserCog, roles: ['ADMIN'] },
  { to: '/panel/ajustes', label: 'Ajustes', icon: Settings, roles: ['ADMIN'] },
];

/** La sección actual, para el contexto de la barra superior. */
export const sectionFor = (pathname: string) =>
  [...NAV].reverse().find((item) => pathname === item.to || pathname.startsWith(`${item.to}/`))
    ?.label ?? 'Panel';
