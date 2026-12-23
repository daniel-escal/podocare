import { WEEKDAY_LABEL, type TimeRange } from '@podocare/contracts';
import { Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toDraft, validate, type DraftRange } from './model';

/** Horario semanal con varios tramos por día; el hueco entre tramos es el descanso. */
export function WeeklyHoursEditor({
  initial,
  onSave,
  saving,
}: {
  initial: TimeRange[];
  onSave: (ranges: TimeRange[]) => void;
  saving?: boolean;
}) {
  const [draft, setDraft] = useState(() => toDraft(initial));
  const [submitted, setSubmitted] = useState(false);
  const result = validate(draft);
  const errors = submitted ? result.errors : new Map<number, string>();

  const update = (key: number, patch: Partial<DraftRange>) =>
    setDraft((d) => d.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const add = (weekday: number) =>
    setDraft((d) => {
      const last = d.filter((r) => r.weekday === weekday).at(-1);
      const key = d.reduce((max, r) => Math.max(max, r.key), 0) + 1;
      return [
        ...d,
        { key, weekday, start: last ? '16:00' : '09:00', end: last ? '20:00' : '14:00' },
      ];
    });
  const copyMonday = () =>
    setDraft((d) => {
      const monday = d.filter((r) => r.weekday === 1);
      let key = d.reduce((max, r) => Math.max(max, r.key), 0);
      const copies = [2, 3, 4, 5].flatMap((weekday) =>
        monday.map((r) => ({ ...r, weekday, key: ++key })),
      );
      return [...d.filter((r) => r.weekday === 1 || r.weekday > 5), ...copies];
    });

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        setSubmitted(true);
        if (result.ok) onSave(result.ranges);
      }}
    >
      <ul className="divide-y border-y">
        {[1, 2, 3, 4, 5, 6, 7].map((weekday) => {
          const day = WEEKDAY_LABEL[weekday] ?? '';
          const rows = draft.filter((r) => r.weekday === weekday);
          return (
            <li key={weekday} className="grid gap-2 py-3 sm:grid-cols-[7rem_1fr]">
              <p className="pt-2 text-sm font-medium">{day}</p>
              <div className="space-y-2" role="group" aria-label={day}>
                {rows.length === 0 && <p className="pt-2 text-sm text-muted-foreground">Cerrado</p>}
                {rows.map((r, i) => {
                  const error = errors.get(r.key);
                  const errorId = error ? `hours-error-${r.key}` : undefined;
                  return (
                    <div key={r.key}>
                      <div className="flex items-center gap-2">
                        <Input
                          type="time"
                          className="h-11 w-28 tabular-nums md:h-9"
                          value={r.start}
                          aria-label={`${day}, tramo ${i + 1}: inicio`}
                          aria-invalid={!!error}
                          aria-describedby={errorId}
                          onChange={(e) => update(r.key, { start: e.target.value })}
                        />
                        <span aria-hidden>–</span>
                        <Input
                          type="time"
                          className="h-11 w-28 tabular-nums md:h-9"
                          value={r.end}
                          aria-label={`${day}, tramo ${i + 1}: fin`}
                          aria-invalid={!!error}
                          aria-describedby={errorId}
                          onChange={(e) => update(r.key, { end: e.target.value })}
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-11 md:size-9"
                          aria-label={`Quitar el tramo ${i + 1} del ${day.toLowerCase()}`}
                          onClick={() => setDraft((d) => d.filter((x) => x.key !== r.key))}
                        >
                          <Trash2 aria-hidden />
                        </Button>
                      </div>
                      {error && (
                        <p id={errorId} className="mt-1 text-xs text-destructive">
                          {error}
                        </p>
                      )}
                    </div>
                  );
                })}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-11 md:h-8"
                  onClick={() => add(weekday)}
                  aria-label={`Añadir tramo el ${day.toLowerCase()}`}
                >
                  <Plus aria-hidden /> Añadir tramo
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
      {submitted && result.general && (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {result.general}
        </p>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        <Button type="submit" disabled={saving}>
          Guardar horario
        </Button>
        <Button type="button" variant="outline" onClick={copyMonday}>
          Copiar el lunes a martes-viernes
        </Button>
      </div>
    </form>
  );
}
