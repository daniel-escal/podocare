import { zodResolver } from '@hookform/resolvers/zod';
import { registerSchema, type RegisterInput } from '@podocare/contracts';
import type { ReactNode } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Link } from 'react-router';
import { isDemo } from '@/components/DemoBanner';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { spanishErrors } from './form';
import { Field, Notice, SubmitButton, textLink } from './ui';

/** Alta de paciente. La usan «Crear cuenta» y el último paso de la reserva. */
export function RegisterForm({
  submitLabel,
  pending,
  onSubmit,
  children,
}: {
  submitLabel: string;
  pending: boolean;
  onSubmit: (data: RegisterInput) => void;
  /** Avisos, justo encima del botón. */
  children?: ReactNode;
}) {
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
  return (
    <form noValidate className="space-y-4" onSubmit={handleSubmit((data) => onSubmit(data))}>
      {isDemo && (
        <Notice tone="warning">
          Es una demostración. Invéntate los datos: no pongas tu correo, tu teléfono ni una
          contraseña que uses.
        </Notice>
      )}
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
        hint="Al menos 10 letras o números. Por ejemplo, tres palabras seguidas."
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
                className="size-8 rounded-lg border-foreground bg-card"
                checked={field.value === true}
                onCheckedChange={(v) => field.onChange(v === true)}
                aria-invalid={!!errors.acceptTerms}
                aria-describedby={errors.acceptTerms ? 'terms-error' : undefined}
              />
              <Label
                htmlFor="acceptTerms"
                className="min-h-11 flex-1 text-lg leading-snug font-normal"
              >
                Acepto los términos y la política de privacidad
              </Label>
            </div>
            <Link to="/privacidad" target="_blank" rel="noopener" className={textLink}>
              Leer términos y privacidad (se abre aparte)
            </Link>
            {errors.acceptTerms && (
              <p id="terms-error" className="text-base font-medium text-destructive">
                {errors.acceptTerms.message}
              </p>
            )}
          </div>
        )}
      />
      {children}
      <SubmitButton pending={pending} className="h-14 w-full text-xl">
        {submitLabel}
      </SubmitButton>
    </form>
  );
}
