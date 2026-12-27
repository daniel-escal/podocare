import {
  formatPrice,
  suggestSlots,
  toLocalDate,
  type AvailabilitySlot,
  type PublicClinic,
  type Service,
} from '@podocare/contracts';
import { ChevronRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { addDays, longDate } from '../dates';
import { bookingWindow, useAvailability } from '../queries';
import { BigTime } from './BigTime';
import { ErrorState, ListSkeleton, tall } from '../ui';

function Choice({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        className="flex min-h-20 w-full items-center gap-4 rounded-3xl bg-sand px-6 py-5 text-left outline-none hover:bg-sand-strong focus-visible:ring-[3px] focus-visible:ring-ring"
      >
        <span className="min-w-0 flex-1">{children}</span>
        <ChevronRight className="size-7 shrink-0 text-primary" aria-hidden />
      </button>
    </li>
  );
}

export function ServiceStep({
  services,
  onSelect,
}: {
  services: Service[];
  onSelect: (id: string) => void;
}) {
  if (!services.length)
    return <p>Ahora mismo no hay servicios que reservar online. Llámanos para pedir cita.</p>;
  return (
    <ul className="space-y-3">
      {services.map((s) => (
        <Choice key={s.id} onClick={() => onSelect(s.id)}>
          <span className="block text-xl font-bold">{s.name}</span>
          {s.description && <span className="block">{s.description}</span>}
          <span className="block font-medium tabular-nums">{formatPrice(s.priceCents)}</span>
        </Choice>
      ))}
    </ul>
  );
}

export function QuickStep({
  clinic,
  serviceId,
  onSelect,
  onOtherDays,
}: {
  clinic: PublicClinic;
  serviceId: string;
  onSelect: (slot: AvailabilitySlot) => void;
  onOtherDays: () => void;
}) {
  const { today } = bookingWindow(clinic);
  const availability = useAvailability(clinic, { serviceId }, today, addDays(today, 21));
  if (availability.isError)
    return <ErrorState error={availability.error} onRetry={() => void availability.refetch()} />;
  if (!availability.data || availability.isPlaceholderData) return <ListSkeleton />;
  const slots = suggestSlots(availability.data.days, clinic.timezone);
  return (
    <>
      {slots.length > 0 ? (
        <ul className="space-y-3">
          {slots.map((slot) => (
            <Choice key={slot.startsAt} onClick={() => onSelect(slot)}>
              <span className="block text-xl">
                {longDate(toLocalDate(slot.startsAt, clinic.timezone))}
              </span>
              <BigTime startsAt={slot.startsAt} timezone={clinic.timezone} />
            </Choice>
          ))}
        </ul>
      ) : (
        <p role="status">No quedan citas en las próximas tres semanas.</p>
      )}
      <Button
        variant="outline"
        className={cn(tall, 'mt-6 w-full border-input bg-transparent')}
        onClick={onOtherDays}
      >
        Ver otros días y horas
      </Button>
    </>
  );
}
