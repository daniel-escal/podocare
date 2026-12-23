import { NavLink } from 'react-router';
import { useUser } from '@/lib/session';
import { cn } from '@/lib/utils';
import { NAV } from './nav';

export function SideNav({ onNavigate }: { onNavigate?: () => void }) {
  const { role } = useUser();
  return (
    <nav aria-label="Principal">
      <ul className="space-y-0.5 px-2">
        {NAV.filter((item) => item.roles.includes(role)).map(({ to, label, icon: Icon }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={to === '/panel'}
              onClick={onNavigate}
              className={({ isActive }) =>
                cn(
                  'flex h-11 items-center gap-3 rounded-md px-3 text-sm lg:h-9',
                  isActive
                    ? 'bg-accent font-semibold text-accent-foreground'
                    : 'hover:bg-secondary',
                )
              }
            >
              <Icon className="size-4" aria-hidden />
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
