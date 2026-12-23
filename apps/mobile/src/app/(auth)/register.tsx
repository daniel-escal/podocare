import { Ionicons } from '@expo/vector-icons';
import { zodResolver } from '@hookform/resolvers/zod';
import { registerSchema, type RegisterInput } from '@podocare/contracts';
import { useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { Pressable, View } from 'react-native';
import { Button } from '@/components/Button';
import { Notice } from '@/components/States';
import { Text } from '@/components/Text';
import { FormInput } from '@/components/TextField';
import { color, space, TOUCH } from '@/components/theme';
import { AuthScreen } from '@/features/auth/AuthScreen';
import { api, errorMessage } from '@/lib/api';
import { useSession } from '@/lib/session';

export default function Register() {
  const { signIn } = useSession();
  const { control, handleSubmit, formState } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: { firstName: '', lastName: '', email: '', phone: '', password: '' },
  });
  const register = useMutation({
    mutationFn: (input: RegisterInput) => api.auth.register(input),
    onSuccess: signIn,
  });
  const termsError = formState.errors.acceptTerms?.message;
  return (
    <AuthScreen
      title="Crear cuenta"
      intro="Con tus datos podremos darte cita y avisarte de cambios."
    >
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
        hint="Al menos 10 caracteres"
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
                size={24}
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
      {register.error && <Notice tone="danger">{errorMessage(register.error)}</Notice>}
      <Button
        label="Crear cuenta"
        busy={register.isPending}
        onPress={() => void handleSubmit((v) => register.mutate(v))()}
      />
    </AuthScreen>
  );
}
