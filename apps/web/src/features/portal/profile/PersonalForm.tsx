import { zodResolver } from '@hookform/resolvers/zod';
import { updateMyProfileSchema } from '@podocare/contracts';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { errorMessage, useSession, useUser } from '@/lib/session';
import { spanishErrors } from '../form';
import { Field, Notice, SubmitButton } from '../ui';

export function PersonalForm() {
  const user = useUser();
  const { updateUser } = useSession();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(updateMyProfileSchema, spanishErrors),
    defaultValues: { firstName: user.firstName, lastName: user.lastName, phone: user.phone ?? '' },
  });
  const save = useMutation({
    mutationFn: api.patients.updateMe,
    onSuccess: (updated) => {
      updateUser(updated);
      toast.success('Datos guardados');
    },
  });
  return (
    <form noValidate className="space-y-4" onSubmit={handleSubmit((data) => save.mutate(data))}>
      <Field
        label="Nombre"
        autoComplete="given-name"
        maxLength={60}
        error={errors.firstName?.message}
        {...register('firstName')}
      />
      <Field
        label="Apellidos"
        autoComplete="family-name"
        maxLength={90}
        error={errors.lastName?.message}
        {...register('lastName')}
      />
      <Field
        label="Teléfono"
        type="tel"
        autoComplete="tel"
        error={errors.phone?.message}
        {...register('phone')}
      />
      <p className="text-muted-foreground">
        Correo: <span className="break-all">{user.email}</span>. Es tu usuario de acceso y no se
        puede cambiar.
      </p>
      {save.isError && <Notice>{errorMessage(save.error)}</Notice>}
      <SubmitButton pending={save.isPending}>Guardar datos</SubmitButton>
    </form>
  );
}
