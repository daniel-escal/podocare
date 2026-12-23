import { createClosureSchema, type Closure, type CreateClosureInput } from '@podocare/contracts';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { api } from '@/lib/api';
import { formResolver } from '../lib/forms';
import { formatDay } from '../lib/time';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { Field } from '../ui/Field';
import { EmptyState } from '../ui/QueryState';
import { useSettingsMutation } from './useSettingsMutation';

const period = (c: Closure) =>
  c.startDate === c.endDate
    ? formatDay(c.startDate)
    : `${formatDay(c.startDate)} – ${formatDay(c.endDate)}`;

export function Closures({ closures }: { closures: Closure[] }) {
  const form = useForm<CreateClosureInput>({
    resolver: formResolver(createClosureSchema),
    defaultValues: { startDate: '', endDate: '', reason: '' },
  });
  const { errors } = form.formState;
  const [removing, setRemoving] = useState<Closure | null>(null);
  const add = useSettingsMutation(api.clinic.addClosure, 'Cierre añadido', () => form.reset());
  const remove = useSettingsMutation(api.clinic.removeClosure, 'Cierre quitado', () =>
    setRemoving(null),
  );
  const field = (name: 'startDate' | 'endDate' | 'reason', label: string, type: string) => (
    <Field
      label={label}
      error={
        errors[name] &&
        (type === 'date' && !form.getValues(name) ? 'Indica la fecha' : errors[name].message)
      }
    >
      {(f) => <Input {...f} type={type} className="h-11 md:h-9" {...form.register(name)} />}
    </Field>
  );

  return (
    <div className="max-w-2xl space-y-6">
      <form
        noValidate
        className="grid items-start gap-3 sm:grid-cols-[10rem_10rem_1fr]"
        onSubmit={form.handleSubmit((v) => add.mutate(v))}
      >
        {field('startDate', 'Desde', 'date')}
        {field('endDate', 'Hasta', 'date')}
        {field('reason', 'Motivo', 'text')}
        <Button type="submit" className="h-11 justify-self-start md:h-9" disabled={add.isPending}>
          Añadir cierre
        </Button>
      </form>
      {closures.length === 0 ? (
        <EmptyState title="No hay cierres previstos">
          Añade festivos o vacaciones de la clínica.
        </EmptyState>
      ) : (
        <ul className="divide-y border-y">
          {closures.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <div>
                <p className="font-medium">{c.reason}</p>
                <p className="text-muted-foreground tabular-nums">{period(c)}</p>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="h-11 md:h-8"
                onClick={() => setRemoving(c)}
              >
                Quitar cierre
              </Button>
            </li>
          ))}
        </ul>
      )}
      <ConfirmDialog
        open={!!removing}
        title="Quitar cierre"
        description={
          removing ? `Se podrán reservar citas: ${removing.reason}, ${period(removing)}.` : ''
        }
        confirmLabel="Quitar cierre"
        pending={remove.isPending}
        onCancel={() => setRemoving(null)}
        onConfirm={() => removing && remove.mutate(removing.id)}
      />
    </div>
  );
}
