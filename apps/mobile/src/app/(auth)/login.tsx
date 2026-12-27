import { zodResolver } from '@hookform/resolvers/zod';
import { loginSchema } from '@podocare/contracts';
import { useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useRef, type ComponentRef } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import type { TextInput } from 'react-native';
import { Button } from '@/components/Button';
import { Notice } from '@/components/States';
import { FormInput, Input } from '@/components/TextField';
import { AuthScreen } from '@/features/auth/AuthScreen';
import { api, errorMessage } from '@/lib/api';
import { useSession } from '@/lib/session';

export default function Login() {
  const { signIn } = useSession();
  const password = useRef<ComponentRef<typeof TextInput>>(null);
  const { control, handleSubmit, setValue, formState } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });
  const passwordValue = useWatch({ control, name: 'password' });
  const login = useMutation({ mutationFn: api.auth.login, onSuccess: signIn });
  const submit = () => void handleSubmit((values) => login.mutate(values))();
  return (
    <AuthScreen title="Entrar">
      <FormInput
        control={control}
        name="email"
        label="Correo"
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        autoCorrect={false}
        returnKeyType="next"
        onSubmitEditing={() => password.current?.focus()}
      />
      <Input
        ref={password}
        label="Contraseña"
        secureTextEntry
        autoComplete="current-password"
        returnKeyType="go"
        onSubmitEditing={submit}
        value={passwordValue}
        onChangeText={(v) => setValue('password', v, { shouldValidate: formState.isSubmitted })}
        error={formState.errors.password?.message}
      />
      {login.error && <Notice tone="danger">{errorMessage(login.error)}</Notice>}
      <Button label="Entrar" busy={login.isPending} onPress={submit} />
      <Button
        label="He olvidado mi contraseña"
        variant="link"
        onPress={() => router.push('/forgot-password')}
      />
      <Button label="Crear cuenta" variant="link" onPress={() => router.push('/register')} />
    </AuthScreen>
  );
}
