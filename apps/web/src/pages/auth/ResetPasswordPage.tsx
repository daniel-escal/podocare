import { zodResolver } from '@hookform/resolvers/zod';
import { resetPasswordSchema } from '@podocare/contracts';
import { useMutation } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate } from 'react-router';
import { Field, Notice, SubmitButton, textLink } from '@/features/portal/ui';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/session';
import { AuthShell } from './AuthShell';

const passwordOnly = resetPasswordSchema.pick({ password: true });

export default function ResetPasswordPage() {
  const { hash, pathname } = useLocation();
  const navigate = useNavigate();
  const readToken = () => new URLSearchParams(hash.slice(1)).get('token') ?? '';
  const [token, setToken] = useState(readToken);
  // Si llega otro enlace con la página ya abierta, manda el nuevo.
  if (hash && readToken() !== token) setToken(readToken());
  // El token no debe quedarse en la barra de direcciones ni en el historial.
  useEffect(() => {
    if (hash) void navigate(pathname, { replace: true });
  }, [hash, pathname, navigate]);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(passwordOnly), defaultValues: { password: '' } });
  const save = useMutation({
    mutationFn: (data: { password: string }) => api.auth.resetPassword(token, data.password),
  });
  const askAgain = (
    <p className="mt-4">
      <Link to="/recuperar" className={textLink}>
        Pedir un enlace nuevo
      </Link>
    </p>
  );

  return (
    <AuthShell title="Nueva contraseña">
      {!resetPasswordSchema.shape.token.safeParse(token).success ? (
        <>
          <Notice>
            El enlace no es válido o está incompleto. Ábrelo de nuevo desde el correo o pide otro.
          </Notice>
          {askAgain}
        </>
      ) : save.isSuccess ? (
        <>
          <Notice tone="success">Contraseña cambiada. Ya puedes entrar con ella.</Notice>
          <p className="mt-4">
            <Link to="/entrar" className={textLink}>
              Entrar
            </Link>
          </p>
        </>
      ) : (
        <>
          <form
            noValidate
            className="space-y-4"
            onSubmit={handleSubmit((data) => save.mutate(data))}
          >
            <Field
              label="Contraseña nueva"
              type="password"
              autoComplete="new-password"
              hint="Al menos 10 caracteres."
              error={errors.password?.message}
              {...register('password')}
            />
            {save.isError && <Notice>{errorMessage(save.error)}</Notice>}
            <SubmitButton pending={save.isPending} className="w-full">
              Guardar contraseña
            </SubmitButton>
          </form>
          {save.isError && askAgain}
        </>
      )}
    </AuthShell>
  );
}
