import {
  createProfessionalSchema,
  type CreateProfessionalInput,
  type ProfessionalDetail,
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
import { useInvalidate, useServices } from '../lib/queries';
import { AppDialog, FormActions } from '../ui/AppDialog';
import { CheckList } from '../ui/CheckList';
import { Field } from '../ui/Field';

export function ProfessionalDialog({
  professional,
  onClose,
  onSaved,
}: {
  professional?: ProfessionalDetail;
  onClose: () => void;
  onSaved?: (p: ProfessionalDetail) => void;
}) {
  const invalidate = useInvalidate();
  const services = useServices();
  const form = useForm<CreateProfessionalInput>({
    resolver: formResolver(createProfessionalSchema, ['licenseNumber', 'bio']),
    defaultValues: {
      firstName: professional?.firstName ?? '',
      lastName: professional?.lastName ?? '',
      title: professional?.title ?? 'Podólogo/a',
      licenseNumber: professional?.licenseNumber ?? '',
      bio: professional?.bio ?? '',
      color: professional?.color ?? '#134B50',
      canManageAvailability: professional?.canManageAvailability ?? true,
      serviceIds: professional?.serviceIds ?? [],
    },
  });
  const { errors } = form.formState;
  const mutation = useMutation({
    mutationFn: (v: CreateProfessionalInput) =>
      professional ? api.professionals.update(professional.id, v) : api.professionals.create(v),
    onSuccess: async (saved) => {
      toast.success(professional ? 'Cambios guardados' : 'Profesional creado');
      await invalidate('professionals', 'services');
      onClose();
      onSaved?.(saved);
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const text = (name: 'firstName' | 'lastName' | 'title' | 'licenseNumber', label: string) => (
    <Field label={label} error={errors[name]?.message}>
      {(f) => <Input {...f} className="h-11 md:h-9" {...form.register(name)} />}
    </Field>
  );

  return (
    <AppDialog
      open
      onClose={onClose}
      title={professional ? 'Editar profesional' : 'Nuevo profesional'}
      className="sm:max-w-xl"
    >
      <form
        noValidate
        className="space-y-4"
        onSubmit={form.handleSubmit((v) => mutation.mutate(v))}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          {text('firstName', 'Nombre')}
          {text('lastName', 'Apellidos')}
          {text('title', 'Puesto')}
          {text('licenseNumber', 'Número de colegiado (opcional)')}
          <Field
            label="Presentación (opcional)"
            className="sm:col-span-2"
            error={errors.bio?.message}
            hint="Se muestra a los pacientes."
          >
            {(f) => <Textarea {...f} {...form.register('bio')} />}
          </Field>
          <Field label="Color en la agenda" error={errors.color?.message}>
            {(f) => (
              <Input
                {...f}
                type="color"
                className="h-11 w-20 p-1 md:h-9"
                {...form.register('color')}
              />
            )}
          </Field>
        </div>
        {!professional && (
          <Controller
            control={form.control}
            name="serviceIds"
            render={({ field }) => (
              <CheckList
                legend="Servicios que presta"
                empty="Todavía no hay servicios."
                options={(services.data ?? []).map((s) => ({ id: s.id, label: s.name }))}
                value={field.value ?? []}
                onChange={field.onChange}
              />
            )}
          />
        )}
        <FormActions>
          <Button type="button" variant="outline" onClick={onClose}>
            Volver
          </Button>
          <Button type="submit" disabled={mutation.isPending}>
            {professional ? 'Guardar cambios' : 'Crear profesional'}
          </Button>
        </FormActions>
      </form>
    </AppDialog>
  );
}
