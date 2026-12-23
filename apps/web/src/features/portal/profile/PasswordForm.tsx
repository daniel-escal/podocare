import { zodResolver } from '@hookform/resolvers/zod';
import { changePasswordSchema } from '@podocare/contracts';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { errorMessage, useSession, useUser } from '@/lib/session';
import { spanishErrors } from '../form';
import { Field, Notice, SubmitButton } from '../ui';

export function PasswordForm() {
  const { email } = useUser();
  const { signIn } = useSession();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(changePasswordSchema, spanishErrors),
    defaultValues: { currentPassword: '', newPassword: '' },
  });
  const save = useMutation({
    mutationFn: (data: { currentPassword: string; newPassword: string }) =>
      api.auth.changePassword(data.currentPassword, data.newPassword),
    onSuccess: (auth) => {
      signIn(auth);
      reset();
      toast.success('Contraseña cambiada');
    },
  });
  return (
    <form noValidate className="space-y-4" onSubmit={handleSubmit((data) => save.mutate(data))}>
      <input type="hidden" autoComplete="username" value={email} readOnly />
      <Field
        label="Contraseña actual"
        type="password"
        autoComplete="current-password"
        error={errors.currentPassword?.message}
        {...register('currentPassword')}
      />
      <Field
        label="Contraseña nueva"
        type="password"
        autoComplete="new-password"
        hint="Al menos 10 caracteres."
        error={errors.newPassword?.message}
        {...register('newPassword')}
      />
      {save.isError && <Notice>{errorMessage(save.error)}</Notice>}
      <SubmitButton pending={save.isPending}>Cambiar contraseña</SubmitButton>
    </form>
  );
}
