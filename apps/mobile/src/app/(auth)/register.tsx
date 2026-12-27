import { useMutation } from '@tanstack/react-query';
import { Notice } from '@/components/States';
import { AuthScreen } from '@/features/auth/AuthScreen';
import { RegisterForm } from '@/features/auth/RegisterForm';
import { api, errorMessage } from '@/lib/api';
import { useSession } from '@/lib/session';

export default function Register() {
  const { signIn } = useSession();
  const register = useMutation({ mutationFn: api.auth.register, onSuccess: signIn });
  return (
    <AuthScreen
      title="Crear cuenta"
      intro="Con tus datos podremos darte cita y avisarte de cambios."
    >
      <RegisterForm
        submitLabel="Crear cuenta"
        busy={register.isPending}
        onSubmit={(input) => register.mutate(input)}
      >
        {register.error && <Notice tone="danger">{errorMessage(register.error)}</Notice>}
      </RegisterForm>
    </AuthScreen>
  );
}
