import {
  createStaffSchema,
  fullName,
  ROLE_LABEL,
  updateStaffSchema,
  type CreateStaffInput,
  type StaffUser,
  type UpdateStaffInput,
} from '@podocare/contracts';
import { useMutation } from '@tanstack/react-query';
import { useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { api } from '@/lib/api';
import { errorMessage, useUser } from '@/lib/session';
import { formResolver } from '../lib/forms';
import { useAllProfessionals, useInvalidate } from '../lib/queries';
import { AppDialog, FormActions } from '../ui/AppDialog';
import { Field } from '../ui/Field';
import { NativeSelect } from '../ui/NativeSelect';
import { SwitchRow } from '../ui/SwitchRow';

const STAFF_ROLES = ['RECEPTIONIST', 'PODIATRIST', 'ADMIN'] as const;

export function CreateStaffDialog({ onClose }: { onClose: () => void }) {
  const invalidate = useInvalidate();
  const professionals = useAllProfessionals();
  const form = useForm<CreateStaffInput>({
    resolver: formResolver(createStaffSchema, ['professionalId']),
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      password: '',
      role: 'RECEPTIONIST',
      professionalId: '',
    },
  });
  const { errors } = form.formState;
  const role = useWatch({ control: form.control, name: 'role' });
  const free = (professionals.data ?? []).filter((p) => !p.userId);
  const mutation = useMutation({
    mutationFn: ({ professionalId, ...v }: CreateStaffInput) =>
      api.staff.create(v.role === 'PODIATRIST' ? { ...v, professionalId } : v),
    onSuccess: async () => {
      toast.success('Cuenta creada');
      await invalidate('staff', 'professionals');
      onClose();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const input = (
    name: 'firstName' | 'lastName' | 'email' | 'password',
    label: string,
    type = 'text',
    hint?: string,
  ) => (
    <Field label={label} error={errors[name]?.message} hint={hint}>
      {(f) => (
        <Input
          {...f}
          type={type}
          autoComplete={type === 'password' ? 'new-password' : 'off'}
          className="h-11 md:h-9"
          {...form.register(name)}
        />
      )}
    </Field>
  );

  return (
    <AppDialog open onClose={onClose} title="Nueva cuenta del equipo" className="sm:max-w-xl">
      <form
        noValidate
        className="space-y-4"
        onSubmit={form.handleSubmit((v) => mutation.mutate(v))}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          {input('firstName', 'Nombre')}
          {input('lastName', 'Apellidos')}
          {input('email', 'Correo', 'email')}
          {input('password', 'Contraseña inicial', 'password', 'Mínimo 10 caracteres.')}
          <Field label="Rol">
            {(f) => (
              <NativeSelect {...f} {...form.register('role')}>
                {STAFF_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {ROLE_LABEL[r]}
                  </option>
                ))}
              </NativeSelect>
            )}
          </Field>
          {role === 'PODIATRIST' && (
            <Field
              label="Ficha profesional"
              error={errors.professionalId?.message}
              hint={
                free.length ? undefined : 'No hay fichas sin cuenta. Crea antes el profesional.'
              }
            >
              {(f) => (
                <NativeSelect {...f} {...form.register('professionalId')}>
                  <option value="">Elige una ficha</option>
                  {free.map((p) => (
                    <option key={p.id} value={p.id}>
                      {fullName(p)}
                    </option>
                  ))}
                </NativeSelect>
              )}
            </Field>
          )}
        </div>
        <FormActions>
          <Button type="button" variant="outline" onClick={onClose}>
            Volver
          </Button>
          <Button type="submit" disabled={mutation.isPending}>
            Crear cuenta
          </Button>
        </FormActions>
      </form>
    </AppDialog>
  );
}

export function EditStaffDialog({ member, onClose }: { member: StaffUser; onClose: () => void }) {
  const invalidate = useInvalidate();
  const self = useUser().id === member.id;
  const form = useForm<UpdateStaffInput>({
    resolver: formResolver(updateStaffSchema),
    defaultValues: {
      firstName: member.firstName,
      lastName: member.lastName,
      role: member.role === 'PATIENT' ? undefined : member.role,
      isActive: member.isActive,
    },
  });
  const { errors } = form.formState;
  const isActive = useWatch({ control: form.control, name: 'isActive' });
  const mutation = useMutation({
    mutationFn: ({ role, isActive: active, ...v }: UpdateStaffInput) =>
      api.staff.update(member.id, self ? v : { ...v, role, isActive: active }),
    onSuccess: async () => {
      toast.success('Cambios guardados');
      await invalidate('staff');
      onClose();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const roles = STAFF_ROLES.filter((r) => r !== 'PODIATRIST' || member.professionalId);

  return (
    <AppDialog open onClose={onClose} title="Editar cuenta" description={member.email}>
      <form
        noValidate
        className="space-y-4"
        onSubmit={form.handleSubmit((v) => mutation.mutate(v))}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Nombre" error={errors.firstName?.message}>
            {(f) => <Input {...f} className="h-11 md:h-9" {...form.register('firstName')} />}
          </Field>
          <Field label="Apellidos" error={errors.lastName?.message}>
            {(f) => <Input {...f} className="h-11 md:h-9" {...form.register('lastName')} />}
          </Field>
          <Field
            label="Rol"
            hint={
              self
                ? 'No puedes cambiar tu propio rol ni desactivarte.'
                : 'Al cambiar el rol se cierran sus sesiones.'
            }
          >
            {(f) => (
              <NativeSelect {...f} disabled={self} {...form.register('role')}>
                {roles.map((r) => (
                  <option key={r} value={r}>
                    {ROLE_LABEL[r]}
                  </option>
                ))}
              </NativeSelect>
            )}
          </Field>
        </div>
        <SwitchRow
          label="Cuenta activa"
          hint="Si la desactivas, no podrá entrar."
          checked={isActive ?? true}
          disabled={self}
          onChange={(v) => form.setValue('isActive', v)}
        />
        <FormActions>
          <Button type="button" variant="outline" onClick={onClose}>
            Volver
          </Button>
          <Button type="submit" disabled={mutation.isPending}>
            Guardar cambios
          </Button>
        </FormActions>
      </form>
    </AppDialog>
  );
}
