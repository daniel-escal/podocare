import { fullName, type Professional } from '@podocare/contracts';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Field } from '../ui/Field';
import { NativeSelect } from '../ui/NativeSelect';
import { PRESETS, type PresetId } from './range';

export function Filters({
  preset,
  from,
  to,
  professionalId,
  professionals,
  onChange,
}: {
  preset: PresetId;
  from: string;
  to: string;
  professionalId: string;
  professionals: Professional[];
  onChange: (changes: Record<string, string>) => void;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-end gap-3">
      <div role="group" aria-label="Periodo" className="flex flex-wrap gap-1">
        {PRESETS.map((p) => (
          <Button
            key={p.id}
            variant={preset === p.id ? 'secondary' : 'ghost'}
            className="h-11 border md:h-9"
            aria-pressed={preset === p.id}
            onClick={() =>
              onChange({
                periodo: p.id,
                ...(p.id === 'otro' ? { desde: from, hasta: to } : { desde: '', hasta: '' }),
              })
            }
          >
            {p.label}
          </Button>
        ))}
      </div>
      {preset === 'otro' && (
        <div className="flex gap-2">
          <Field label="Desde">
            {(f) => (
              <Input
                {...f}
                type="date"
                className="h-11 bg-card md:h-9"
                value={from}
                onChange={(e) => onChange({ desde: e.target.value })}
              />
            )}
          </Field>
          <Field label="Hasta">
            {(f) => (
              <Input
                {...f}
                type="date"
                className="h-11 bg-card md:h-9"
                value={to}
                onChange={(e) => onChange({ hasta: e.target.value })}
              />
            )}
          </Field>
        </div>
      )}
      <Field label="Profesional" className="w-full sm:ml-auto sm:w-56">
        {(f) => (
          <NativeSelect
            {...f}
            value={professionalId}
            onChange={(e) => onChange({ profesional: e.target.value })}
          >
            <option value="">Todo el equipo</option>
            {professionals.map((p) => (
              <option key={p.id} value={p.id}>
                {fullName(p)}
              </option>
            ))}
          </NativeSelect>
        )}
      </Field>
    </div>
  );
}
