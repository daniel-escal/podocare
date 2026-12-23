import {
  createServiceSchema,
  fullName,
  type CreateServiceInput,
  type Service,
} from '@podocare/contracts';
import { useMutation } from '@tanstack/react-query';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/session';
import { formResolver } from '../lib/forms';
import { useAllProfessionals, useInvalidate } from '../lib/queries';
import { AppDialog, FormActions } from '../ui/AppDialog';
import { CheckList } from '../ui/CheckList';
import { Field } from '../ui/Field';
import { EurosInput } from './EurosInput';

export function ServiceDialog({ service, onClose }: { service?: Service; onClose: () => void }) {
  const invalidate = useInvalidate();
  const professionals = useAllProfessionals();
  const form = useForm<CreateServiceInput>({
    resolver: formResolver(createServiceSchema, ['preparation']),
    defaultValues: {
      name: service?.name ?? '',
      description: service?.description ?? '',
      durationMinutes: service?.durationMinutes ?? 30,
      bufferMinutes: service?.bufferMinutes ?? 0,
      priceCents: service?.priceCents ?? Number.NaN,
      preparation: service?.preparation ?? '',
      professionalIds: service?.professionalIds ?? [],
    },
  });
  const { errors } = form.formState;
  const mutation = useMutation({
    mutationFn: (v: CreateServiceInput) =>
      service ? api.services.update(service.id, v) : api.services.create(v),
    onSuccess: async () => {
      toast.success(service ? 'Cambios guardados' : 'Servicio creado');
      await invalidate('services', 'professionals', 'availability');
      onClose();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  return (
    <AppDialog
      open
      onClose={onClose}
      title={service ? 'Editar servicio' : 'Nuevo servicio'}
      className="sm:max-w-xl"
    >
      <form
        noValidate
        className="space-y-4"
        onSubmit={form.handleSubmit((v) => mutation.mutate(v))}
      >
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Nombre" className="sm:col-span-3" error={errors.name?.message}>
            {(f) => <Input {...f} className="h-11 md:h-9" {...form.register('name')} />}
          </Field>
          <Field label="Descripción" className="sm:col-span-3" error={errors.description?.message}>
            {(f) => <Textarea {...f} {...form.register('description')} />}
          </Field>
          <Field label="Duración (min)" error={errors.durationMinutes && 'Entre 5 y 480 minutos'}>
            {(f) => (
              <Input
                {...f}
                type="number"
                min={5}
                max={480}
                className="h-11 md:h-9"
                {...form.register('durationMinutes', { valueAsNumber: true })}
              />
            )}
          </Field>
          <Field
            label="Margen después (min)"
            error={errors.bufferMinutes && 'Entre 0 y 120 minutos'}
          >
            {(f) => (
              <Input
                {...f}
                type="number"
                min={0}
                max={120}
                className="h-11 md:h-9"
                {...form.register('bufferMinutes', { valueAsNumber: true })}
              />
            )}
          </Field>
          <Field label="Precio (€)" error={errors.priceCents && 'Escribe un importe válido'}>
            {(f) => (
              <Controller
                control={form.control}
                name="priceCents"
                render={({ field }) => (
                  <EurosInput {...f} value={field.value} onChange={field.onChange} />
                )}
              />
            )}
          </Field>
          <Field
            label="Preparación previa (opcional)"
            className="sm:col-span-3"
            error={errors.preparation?.message}
            hint="Se envía al paciente con la confirmación."
          >
            {(f) => <Textarea {...f} {...form.register('preparation')} />}
          </Field>
        </div>
        <Controller
          control={form.control}
          name="professionalIds"
          render={({ field }) => (
            <CheckList
              legend="Profesionales que lo prestan"
              empty="Todavía no hay profesionales."
              options={(professionals.data ?? []).map((p) => ({ id: p.id, label: fullName(p) }))}
              value={field.value ?? []}
              onChange={field.onChange}
            />
          )}
        />
        <FormActions>
          <Button type="button" variant="outline" onClick={onClose}>
            Volver
          </Button>
          <Button type="submit" disabled={mutation.isPending}>
            {service ? 'Guardar cambios' : 'Crear servicio'}
          </Button>
        </FormActions>
      </form>
    </AppDialog>
  );
}
