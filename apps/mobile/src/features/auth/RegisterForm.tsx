import { Ionicons } from '@expo/vector-icons';
import { zodResolver } from '@hookform/resolvers/zod';
import { registerSchema, type RegisterInput } from '@podocare/contracts';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Pressable, View } from 'react-native';
import { Button } from '@/components/Button';
import { Text } from '@/components/Text';
import { FormInput } from '@/components/TextField';
import { color, space, TOUCH } from '@/components/theme';

/** Alta de paciente. La usan «Crear cuenta» y el último paso de la primera reserva. */
export function RegisterForm({
  submitLabel,
  busy,
  onSubmit,
  children,
}: {
  submitLabel: string;
  busy: boolean;
  onSubmit: (input: RegisterInput) => void;
  /** Avisos, justo encima del botón. */
  children?: ReactNode;
}) {
  const { control, handleSubmit, formState } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: { firstName: '', lastName: '', email: '', phone: '', password: '' },
  });
  const termsError = formState.errors.acceptTerms?.message;
  return (
    <View style={{ gap: space.lg }}>
      <FormInput control={control} name="firstName" label="Nombre" autoComplete="given-name" />
      <FormInput control={control} name="lastName" label="Apellidos" autoComplete="family-name" />
      <FormInput
        control={control}
        name="email"
        label="Correo"
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        autoCorrect={false}
      />
      <FormInput
        control={control}
        name="phone"
        label="Teléfono"
        keyboardType="phone-pad"
        autoComplete="tel"
      />
      <FormInput
        control={control}
        name="password"
        label="Contraseña"
        secureTextEntry
        autoComplete="new-password"
        hint="Al menos 10 letras o números. Por ejemplo, tres palabras seguidas."
      />
      <View style={{ gap: space.xs }}>
        <Controller
          control={control}
          name="acceptTerms"
          render={({ field }) => (
            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked: !!field.value }}
              aria-checked={!!field.value}
              accessibilityLabel="Acepto los términos y la política de privacidad"
              onPress={() => field.onChange(!field.value)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: space.md,
                minHeight: TOUCH,
              }}
            >
              <Ionicons
                name={field.value ? 'checkbox' : 'square-outline'}
                size={28}
                color={field.value ? color.primary : color.borderStrong}
              />
              <Text style={{ flex: 1 }}>Acepto los términos y la política de privacidad</Text>
            </Pressable>
          )}
        />
        {termsError && (
          <Text variant="small" tone="danger">
            {termsError}
          </Text>
        )}
        <Button
          label="Leer privacidad y términos"
          variant="link"
          onPress={() => router.push('/terms')}
        />
      </View>
      {children}
      <Button label={submitLabel} busy={busy} onPress={() => void handleSubmit(onSubmit)()} />
    </View>
  );
}
