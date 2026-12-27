import { formatTime, type AvailabilitySlot, type PublicClinic } from '@podocare/contracts';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { longDate, monthOf } from './dates';
import { MonthCalendar } from './MonthCalendar';
import { bookingWindow, useAvailability, useMonthAvailability, type SlotQuery } from './queries';
import { ErrorState, ListSkeleton, tall } from './ui';

interface DateProps {
  clinic: PublicClinic;
  query: SlotQuery;
  selected: string | null;
  onSelect: (date: string) => void;
}

export function DatePicker({ clinic, query, selected, onSelect }: DateProps) {
  const { today, last } = bookingWindow(clinic);
  const [month, setMonth] = useState(() => monthOf(selected ?? today));
  const availability = useMonthAvailability(clinic, query, month);
  if (availability.isError)
    return <ErrorState error={availability.error} onRetry={() => void availability.refetch()} />;
  const days = new Set(
    (availability.data?.days ?? []).filter((d) => d.slots.length > 0).map((d) => d.date),
  );
  const loading = availability.isFetching;
  return (
    <>
      <MonthCalendar
        month={month}
        onMonthChange={setMonth}
        min={today}
        max={last}
        available={days}
        selected={selected}
        onSelect={onSelect}
        loading={loading}
      />
      {!loading && ![...days].some((d) => monthOf(d) === month) && (
        <p role="status" className="mt-3">
          No hay huecos en este mes.{' '}
          {month < monthOf(last) ? 'Prueba el mes siguiente' : 'Prueba con otro profesional'} o
          llámanos al {clinic.phone}.
        </p>
      )}
    </>
  );
}

interface TimeProps {
  clinic: PublicClinic;
  query: SlotQuery;
  date: string;
  selected: string | null;
  onSelect: (slot: AvailabilitySlot) => void;
}

export function TimePicker({ clinic, query, date, selected, onSelect }: TimeProps) {
  const availability = useAvailability(clinic, query, date, date);
  if (availability.isError)
    return <ErrorState error={availability.error} onRetry={() => void availability.refetch()} />;
  if (availability.isPending && availability.fetchStatus !== 'idle')
    return <ListSkeleton rows={2} />;
  const slots = availability.data?.days.find((d) => d.date === date)?.slots ?? [];
  if (!slots.length)
    return (
      <p role="status">No quedan huecos el {longDate(date).toLowerCase()}. Elige otra fecha.</p>
    );
  const morning = slots.filter((s) => formatTime(s.startsAt, clinic.timezone) < '14:00');
  const groups = [
    ['Mañana', morning],
    ['Tarde', slots.filter((s) => !morning.includes(s))],
  ] as const;
  return (
    <div className="space-y-6">
      {groups
        .filter(([, list]) => list.length > 0)
        .map(([label, list]) => (
          <div key={label} role="group" aria-label={label}>
            <h3 className="mb-2 font-semibold">{label}</h3>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
              {list.map((slot) => (
                <Button
                  key={slot.startsAt}
                  type="button"
                  variant="outline"
                  aria-pressed={slot.startsAt === selected}
                  className={cn(
                    tall,
                    'border-transparent bg-sand font-semibold tabular-nums shadow-none hover:bg-sand-strong',
                    slot.startsAt === selected &&
                      'border-primary bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground',
                  )}
                  onClick={() => onSelect(slot)}
                >
                  {formatTime(slot.startsAt, clinic.timezone)}
                </Button>
              ))}
            </div>
          </div>
        ))}
    </div>
  );
}
