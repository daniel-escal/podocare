import { zodResolver } from '@hookform/resolvers/zod';
import { registerSchema, type RegisterInput } from '@podocare/contracts';
import { useMutation } from '@tanstack/react-query';
import { Controller, useForm } from 'react-hook-form';
import { Link, Navigate, useLocation } from 'react-router';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Field, Notice, SubmitButton, textLink } from '@/features/portal/ui';
import { spanishErrors } from '@/features/portal/form';
import { api } from '@/lib/api';
import { errorMessage, useSession } from '@/lib/session';
import { AuthShell } from './AuthShell';
import { redirectTarget } from './redirect';

export default function RegisterPage() {
  const { user, signIn } = useSession();
  const { state } = useLocation();
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(registerSchema, spanishErrors),
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      password: '',
      acceptTerms: false as unknown as true,
    },
  });
  const create = useMutation({
    mutationFn: (data: RegisterInput) => api.auth.register(data),
    onSuccess: signIn,
  });
  if (user) return <Navigate to={redirectTarget(state, user.role)} replace />;
  return (
    <AuthShell title="Crear cuenta" intro="Con tu cuenta reservas, cambias y cancelas tus citas.">
      <form noValidate className="space-y-4" onSubmit={handleSubmit((data) => create.mutate(data))}>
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
        <Field
          label="Correo"
          type="email"
          autoComplete="email"
          error={errors.email?.message}
          {...register('email')}
        />
        <Field
          label="Contraseña"
          type="password"
          autoComplete="new-password"
          hint="Al menos 10 caracteres."
          error={errors.password?.message}
          {...register('password')}
        />
        <Controller
          control={control}
          name="acceptTerms"
          render={({ field }) => (
            <div>
              <div className="flex items-center gap-3">
                <Checkbox
                  id="acceptTerms"
                  ref={field.ref}
                  className="size-6 bg-card"
                  checked={field.value === true}
                  onCheckedChange={(v) => field.onChange(v === true)}
                  aria-invalid={!!errors.acceptTerms}
                  aria-describedby={errors.acceptTerms ? 'terms-error' : undefined}
                />
                <Label htmlFor="acceptTerms" className="min-h-11 flex-1 text-base font-normal">
                  Acepto los términos y la política de privacidad
                </Label>
              </div>
              <Link to="/privacidad" target="_blank" rel="noopener" className={textLink}>
                Leer términos y privacidad (se abre aparte)
              </Link>
              {errors.acceptTerms && (
                <p id="terms-error" className="text-sm font-medium text-destructive">
                  {errors.acceptTerms.message}
                </p>
              )}
            </div>
          )}
        />
        {create.isError && <Notice>{errorMessage(create.error)}</Notice>}
        <SubmitButton pending={create.isPending} className="w-full">
          Crear cuenta
        </SubmitButton>
      </form>
      <p className="mt-4">
        ¿Ya tienes cuenta?{' '}
        <Link to="/entrar" state={state} className={textLink}>
          Entrar
        </Link>
      </p>
    </AuthShell>
  );
}
