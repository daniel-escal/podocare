import { useId } from 'react';
import { Checkbox } from '@/components/ui/checkbox';

export function CheckList({
  legend,
  options,
  value,
  onChange,
  empty,
}: {
  legend: string;
  options: { id: string; label: string }[];
  value: string[];
  onChange: (value: string[]) => void;
  empty: string;
}) {
  const id = useId();
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-medium">{legend}</legend>
      {options.length === 0 && <p className="text-sm text-muted-foreground">{empty}</p>}
      <div className="grid gap-x-4 sm:grid-cols-2">
        {options.map((o) => (
          <label
            key={o.id}
            htmlFor={`${id}-${o.id}`}
            className="flex min-h-11 items-center gap-2 md:min-h-8"
          >
            <Checkbox
              id={`${id}-${o.id}`}
              checked={value.includes(o.id)}
              onCheckedChange={(c) =>
                onChange(c === true ? [...value, o.id] : value.filter((v) => v !== o.id))
              }
            />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
