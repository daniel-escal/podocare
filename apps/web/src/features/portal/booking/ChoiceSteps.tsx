import { formatDuration, formatPrice, type Professional, type Service } from '@podocare/contracts';
import { ChevronRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { ANY_PROFESSIONAL } from './useBookingParams';

function Choice({
  selected,
  onClick,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <li>
      <button
        type="button"
        aria-pressed={selected}
        onClick={onClick}
        className={cn(
          'flex min-h-16 w-full items-center gap-3 rounded-md border bg-card px-4 py-3 text-left outline-none hover:border-primary focus-visible:ring-[3px] focus-visible:ring-ring',
          selected && 'border-primary bg-accent',
        )}
      >
        <span className="min-w-0 flex-1">{children}</span>
        <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
      </button>
    </li>
  );
}

export function ServiceStep({
  services,
  selected,
  onSelect,
}: {
  services: Service[];
  selected: string | null;
  onSelect: (id: string) => void;
}) {
  if (!services.length)
    return <p>Ahora mismo no hay servicios que reservar online. Llámanos para pedir cita.</p>;
  return (
    <ul className="space-y-2">
      {services.map((s) => (
        <Choice key={s.id} selected={s.id === selected} onClick={() => onSelect(s.id)}>
          <span className="block font-semibold">{s.name}</span>
          <span className="block text-muted-foreground tabular-nums">
            {formatDuration(s.durationMinutes)} · {formatPrice(s.priceCents)}
          </span>
        </Choice>
      ))}
    </ul>
  );
}

export function ProfessionalStep({
  professionals,
  selected,
  onSelect,
}: {
  professionals: Professional[];
  selected: string | null;
  onSelect: (id: string) => void;
}) {
  return (
    <ul className="space-y-2">
      <Choice selected={selected === ANY_PROFESSIONAL} onClick={() => onSelect(ANY_PROFESSIONAL)}>
        <span className="block font-semibold">Primero disponible</span>
        <span className="block text-muted-foreground">Te mostramos todos los huecos.</span>
      </Choice>
      {professionals.map((p) => (
        <Choice key={p.id} selected={p.id === selected} onClick={() => onSelect(p.id)}>
          <span className="block font-semibold">
            {p.firstName} {p.lastName}
          </span>
          <span className="block text-muted-foreground">{p.title}</span>
        </Choice>
      ))}
    </ul>
  );
}
