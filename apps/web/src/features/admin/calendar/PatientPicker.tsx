import { createPatientSchema, fullName, type CreatePatientInput } from '@podocare/contracts';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/session';
import { formResolver } from '../lib/forms';
import { keys, useInvalidate } from '../lib/queries';
import { useDebounced } from '../lib/useDebounced';
import { emptyPatient, PatientFields } from '../patients/PatientFields';
import { Field } from '../ui/Field';
import { QueryState, Rows } from '../ui/QueryState';

export interface PickedPatient {
  id: string;
  name: string;
}

export function PatientPicker({
  value,
  onChange,
  error,
}: {
  value: PickedPatient | null;
  onChange: (p: PickedPatient | null) => void;
  error?: string;
}) {
  const [creating, setCreating] = useState(false);
  const [text, setText] = useState('');
  const search = useDebounced(text.trim());
  const query = useQuery({
    queryKey: [...keys.patients, 'picker', search],
    queryFn: () => api.patients.list({ search, pageSize: 5 }),
    enabled: !value && !creating && search.length >= 2,
  });

  if (value) {
    return (
      <div>
        <p className="mb-1.5 text-sm font-medium">Paciente</p>
        <div className="flex items-center justify-between gap-2 rounded-md border bg-card py-1 pr-1 pl-3">
          <span className="truncate">{value.name}</span>
          <Button type="button" variant="ghost" size="sm" onClick={() => onChange(null)}>
            Cambiar paciente
          </Button>
        </div>
      </div>
    );
  }
  if (creating)
    return (
      <NewPatient
        onCancel={() => setCreating(false)}
        onCreated={(p) => {
          setCreating(false);
          onChange(p);
        }}
      />
    );

  return (
    <div className="space-y-2">
      <Field label="Paciente" error={error}>
        {(f) => (
          <Input
            {...f}
            type="search"
            autoComplete="off"
            className="h-11 md:h-9"
            placeholder="Nombre, teléfono o correo"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        )}
      </Field>
      {search.length >= 2 && (
        <QueryState query={query} skeleton={<Rows count={2} />}>
          {(data) =>
            data.items.length === 0 ? (
              <p className="text-sm text-muted-foreground">Ningún paciente coincide.</p>
            ) : (
              <ul className="divide-y rounded-md border bg-card">
                {data.items.map((p) => (
                  <li key={p.id}>
                    <button
                      type="button"
                      className="flex min-h-11 w-full items-center justify-between gap-2 px-3 text-left hover:bg-accent"
                      onClick={() => onChange({ id: p.id, name: fullName(p) })}
                    >
                      <span className="truncate">{fullName(p)}</span>
                      <span className="text-muted-foreground tabular-nums">{p.phone}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )
          }
        </QueryState>
      )}
      <Button type="button" variant="link" className="h-auto p-0" onClick={() => setCreating(true)}>
        Dar de alta un paciente nuevo
      </Button>
    </div>
  );
}

/** Va dentro del formulario de la cita, así que no puede ser otro <form>. */
function NewPatient({
  onCreated,
  onCancel,
}: {
  onCreated: (p: PickedPatient) => void;
  onCancel: () => void;
}) {
  const invalidate = useInvalidate();
  const form = useForm<CreatePatientInput>({
    resolver: formResolver(createPatientSchema, ['email', 'adminNotes']),
    defaultValues: emptyPatient,
  });
  const mutation = useMutation({
    mutationFn: api.patients.create,
    onSuccess: async (p) => {
      toast.success('Paciente creado');
      await invalidate('patients', 'stats');
      onCreated({ id: p.id, name: fullName(p) });
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  return (
    <fieldset
      className="space-y-3 border-l-2 border-sage pl-3"
      onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
    >
      <legend className="text-sm font-medium">Paciente nuevo</legend>
      <PatientFields form={form} />
      <div className="flex gap-2">
        <Button
          type="button"
          variant="outline"
          disabled={mutation.isPending}
          onClick={() => void form.handleSubmit((v) => mutation.mutate(v))()}
        >
          Crear paciente
        </Button>
        <Button type="button" variant="ghost" onClick={onCancel}>
          Buscar uno existente
        </Button>
      </div>
    </fieldset>
  );
}
