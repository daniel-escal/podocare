import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import {
  addDays,
  addMonths,
  isoWeekday,
  lastDayOfMonth,
  longDate,
  monthLabel,
  monthOf,
} from './dates';

const WEEKDAYS = [
  ['L', 'Lunes'],
  ['M', 'Martes'],
  ['X', 'Miércoles'],
  ['J', 'Jueves'],
  ['V', 'Viernes'],
  ['S', 'Sábado'],
  ['D', 'Domingo'],
] as const;

interface Props {
  month: string;
  onMonthChange: (month: string) => void;
  /** Primer y último día reservables. */
  min: string;
  max: string;
  available: ReadonlySet<string>;
  selected: string | null;
  onSelect: (date: string) => void;
  loading?: boolean;
}

export function MonthCalendar({
  month,
  onMonthChange,
  min,
  max,
  available,
  selected,
  onSelect,
  loading,
}: Props) {
  const clamp = (date: string) => (date < min ? min : date > max ? max : date);
  const [cursor, setCursor] = useState<string | null>(selected);
  const firstFree = [...available].sort().find((d) => monthOf(d) === month);
  const active =
    cursor && monthOf(cursor) === month
      ? cursor
      : selected && monthOf(selected) === month
        ? selected
        : (firstFree ?? clamp(`${month}-01`));
  const grid = useRef<HTMLDivElement>(null);
  const shouldFocus = useRef(false);

  useEffect(() => {
    if (!shouldFocus.current) return;
    shouldFocus.current = false;
    grid.current?.querySelector<HTMLButtonElement>(`[data-date="${active}"]`)?.focus();
  }, [active]);

  function move(target: string) {
    const next = clamp(target);
    shouldFocus.current = true;
    setCursor(next);
    if (monthOf(next) !== month) onMonthChange(monthOf(next));
  }
  function onKeyDown(event: KeyboardEvent) {
    const sameDay = (delta: number) => {
      const target = addMonths(month, delta);
      const day = `${target}-${active.slice(8)}`;
      return day > lastDayOfMonth(target) ? lastDayOfMonth(target) : day;
    };
    const targets: Record<string, () => string> = {
      ArrowLeft: () => addDays(active, -1),
      ArrowRight: () => addDays(active, 1),
      ArrowUp: () => addDays(active, -7),
      ArrowDown: () => addDays(active, 7),
      Home: () => addDays(active, 1 - isoWeekday(active)),
      End: () => addDays(active, 7 - isoWeekday(active)),
      PageUp: () => sameDay(-1),
      PageDown: () => sameDay(1),
    };
    const target = targets[event.key];
    if (!target) return;
    event.preventDefault();
    move(target());
  }

  const offset = isoWeekday(`${month}-01`) - 1;
  const days = Number(lastDayOfMonth(month).slice(8));
  const cells = Array.from({ length: Math.ceil((offset + days) / 7) * 7 }, (_, i) => {
    const day = i - offset + 1;
    return day >= 1 && day <= days ? `${month}-${String(day).padStart(2, '0')}` : null;
  });

  return (
    <div className="max-w-md">
      <div className="mb-2 flex items-center justify-between gap-2">
        <Button
          type="button"
          variant="outline"
          className="size-11"
          aria-label="Mes anterior"
          disabled={month <= monthOf(min)}
          onClick={() => onMonthChange(addMonths(month, -1))}
        >
          <ChevronLeft aria-hidden />
        </Button>
        <p className="text-lg font-semibold" aria-live="polite">
          {monthLabel(month)}
        </p>
        <Button
          type="button"
          variant="outline"
          className="size-11"
          aria-label="Mes siguiente"
          disabled={month >= monthOf(max)}
          onClick={() => onMonthChange(addMonths(month, 1))}
        >
          <ChevronRight aria-hidden />
        </Button>
      </div>
      <div
        ref={grid}
        role="grid"
        aria-label={monthLabel(month)}
        aria-busy={loading}
        onKeyDown={onKeyDown}
      >
        <div role="row" className="grid grid-cols-7 text-center text-base text-muted-foreground">
          {WEEKDAYS.map(([short, long]) => (
            <span key={long} role="columnheader" aria-label={long} className="py-2">
              {short}
            </span>
          ))}
        </div>
        {Array.from({ length: cells.length / 7 }, (_, week) => (
          <div key={week} role="row" className="grid grid-cols-7">
            {cells.slice(week * 7, week * 7 + 7).map((date, i) => {
              if (!date) return <span key={i} role="gridcell" />;
              const free = available.has(date);
              const isSelected = date === selected;
              return (
                <span key={date} role="gridcell" aria-selected={isSelected} className="p-0.5">
                  <button
                    type="button"
                    data-date={date}
                    tabIndex={date === active ? 0 : -1}
                    aria-disabled={!free}
                    aria-label={`${longDate(date)}, ${free ? 'con huecos' : loading ? 'comprobando' : 'sin huecos'}`}
                    onClick={() => {
                      setCursor(date);
                      if (free) onSelect(date);
                    }}
                    className={cn(
                      'flex h-12 w-full flex-col items-center justify-center rounded-md tabular-nums outline-none focus-visible:ring-[3px] focus-visible:ring-ring',
                      free
                        ? 'border border-input bg-card font-semibold hover:bg-accent'
                        : 'text-muted-foreground',
                      isSelected &&
                        'border-primary bg-primary text-primary-foreground hover:bg-primary',
                    )}
                  >
                    {Number(date.slice(8))}
                    <span
                      aria-hidden
                      className={cn(
                        'mt-0.5 size-1.5 rounded-full',
                        free
                          ? isSelected
                            ? 'bg-primary-foreground'
                            : 'bg-primary'
                          : 'bg-transparent',
                      )}
                    />
                  </button>
                </span>
              );
            })}
          </div>
        ))}
      </div>
      <p className="mt-2 text-base text-muted-foreground">
        Toca un día con punto: son los que tienen horas libres.
      </p>
    </div>
  );
}
