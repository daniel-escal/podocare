import { zodResolver } from '@hookform/resolvers/zod';
import { loginSchema, type LoginInput } from '@podocare/contracts';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { Link, Navigate, useLocation } from 'react-router';
import { isDemo } from '@/components/DemoBanner';
import { Field, Notice, SubmitButton, textLink } from '@/features/portal/ui';
import { api } from '@/lib/api';
import { errorMessage, useSession } from '@/lib/session';
import { AuthShell } from './AuthShell';
import { redirectTarget } from './redirect';

export default function LoginPage() {
  const { user, signIn } = useSession();
  const { state } = useLocation();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(loginSchema), defaultValues: { email: '', password: '' } });
  const login = useMutation({
    mutationFn: (data: LoginInput) => api.auth.login(data),
    onSuccess: signIn,
  });
  if (user) return <Navigate to={redirectTarget(state, user.role)} replace />;
  return (
    <AuthShell title="Entrar">
      <form noValidate className="space-y-4" onSubmit={handleSubmit((data) => login.mutate(data))}>
        <Field
          label="Correo"
          type="email"
          autoComplete="username"
          error={errors.email?.message}
          {...register('email')}
        />
        <Field
          label="Contraseña"
          type="password"
          autoComplete="current-password"
          error={errors.password?.message}
          {...register('password')}
        />
        {login.isError && <Notice>{errorMessage(login.error)}</Notice>}
        <SubmitButton pending={login.isPending} className="w-full">
          Entrar
        </SubmitButton>
      </form>
      {!isDemo && (
        <p className="mt-4">
          <Link to="/recuperar" className={textLink}>
            He olvidado mi contraseña
          </Link>
        </p>
      )}
      <p>
        ¿No tienes cuenta?{' '}
        <Link to="/registro" state={state} className={textLink}>
          Crear cuenta
        </Link>
      </p>
    </AuthShell>
  );
}
