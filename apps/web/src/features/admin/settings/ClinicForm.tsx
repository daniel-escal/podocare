import {
  updateClinicSchema,
  type ClinicSettings,
  type UpdateClinicInput,
} from '@podocare/contracts';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { api } from '@/lib/api';
import { formResolver } from '../lib/forms';
import { Field } from '../ui/Field';
import { useSettingsMutation } from './useSettingsMutation';

const FIELDS = [
  ['name', 'Nombre de la clínica', 'sm:col-span-2'],
  ['address', 'Dirección', 'sm:col-span-2'],
  ['city', 'Ciudad', ''],
  ['postalCode', 'Código postal', ''],
  ['phone', 'Teléfono', ''],
  ['email', 'Correo', ''],
] as const;

export function ClinicForm({ settings }: { settings: ClinicSettings }) {
  const form = useForm<UpdateClinicInput>({
    resolver: formResolver(updateClinicSchema),
    defaultValues: Object.fromEntries(FIELDS.map(([name]) => [name, settings[name]])),
  });
  const mutation = useSettingsMutation(api.clinic.update, 'Datos guardados');
  return (
    <form
      noValidate
      className="max-w-2xl space-y-4"
      onSubmit={form.handleSubmit((v) => mutation.mutate(v))}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        {FIELDS.map(([name, label, span]) => (
          <Field
            key={name}
            label={label}
            className={span}
            error={form.formState.errors[name]?.message}
          >
            {(f) => <Input {...f} className="h-11 md:h-9" {...form.register(name)} />}
          </Field>
        ))}
      </div>
      <p className="text-muted-foreground">Zona horaria: {settings.timezone}</p>
      <Button type="submit" className="h-11 md:h-9" disabled={mutation.isPending}>
        Guardar datos
      </Button>
    </form>
  );
}
