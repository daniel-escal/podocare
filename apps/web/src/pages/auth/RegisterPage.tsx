import type { RegisterInput } from '@podocare/contracts';
import { useMutation } from '@tanstack/react-query';
import { Link, Navigate, useLocation } from 'react-router';
import { RegisterForm } from '@/features/portal/RegisterForm';
import { Notice, textLink } from '@/features/portal/ui';
import { api } from '@/lib/api';
import { errorMessage, useSession } from '@/lib/session';
import { AuthShell } from './AuthShell';
import { redirectTarget } from './redirect';

export default function RegisterPage() {
  const { user, signIn } = useSession();
  const { state } = useLocation();
  const create = useMutation({
    mutationFn: (data: RegisterInput) => api.auth.register(data),
    onSuccess: signIn,
  });
  if (user) return <Navigate to={redirectTarget(state, user.role)} replace />;
  return (
    <AuthShell title="Crear cuenta" intro="Con tu cuenta reservas, cambias y cancelas tus citas.">
      <RegisterForm
        submitLabel="Crear cuenta"
        pending={create.isPending}
        onSubmit={(data) => create.mutate(data)}
      >
        {create.isError && <Notice>{errorMessage(create.error)}</Notice>}
      </RegisterForm>
      <p className="mt-4">
        ¿Ya tienes cuenta?{' '}
        <Link to="/entrar" state={state} className={textLink}>
          Entrar
        </Link>
      </p>
    </AuthShell>
  );
}
