import { zodResolver } from '@hookform/resolvers/zod';
import { forgotPasswordSchema } from '@podocare/contracts';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router';
import { Field, Notice, SubmitButton, textLink } from '@/features/portal/ui';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/session';
import { AuthShell } from './AuthShell';

export default function ForgotPasswordPage() {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(forgotPasswordSchema), defaultValues: { email: '' } });
  const send = useMutation({
    mutationFn: (data: { email: string }) => api.auth.forgotPassword(data.email),
  });
  return (
    <AuthShell
      title="Recuperar contraseña"
      intro="Escribe tu correo y te enviamos un enlace para elegir una nueva."
    >
      {send.isSuccess ? (
        <Notice tone="success">
          Si hay una cuenta con ese correo, recibirás un enlace en unos minutos. Revisa también la
          carpeta de spam.
        </Notice>
      ) : (
        <form noValidate className="space-y-4" onSubmit={handleSubmit((data) => send.mutate(data))}>
          <Field
            label="Correo"
            type="email"
            autoComplete="username"
            error={errors.email?.message}
            {...register('email')}
          />
          {send.isError && <Notice>{errorMessage(send.error)}</Notice>}
          <SubmitButton pending={send.isPending} className="w-full">
            Enviar enlace
          </SubmitButton>
        </form>
      )}
      <p className="mt-4">
        <Link to="/entrar" className={textLink}>
          Volver a entrar
        </Link>
      </p>
    </AuthShell>
  );
}
