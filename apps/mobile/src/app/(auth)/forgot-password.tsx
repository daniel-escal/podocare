import { zodResolver } from '@hookform/resolvers/zod';
import { forgotPasswordSchema } from '@podocare/contracts';
import { useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/Button';
import { Notice } from '@/components/States';
import { FormInput } from '@/components/TextField';
import { AuthScreen } from '@/features/auth/AuthScreen';
import { api, errorMessage } from '@/lib/api';

export default function ForgotPassword() {
  const { control, handleSubmit } = useForm({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });
  const send = useMutation({ mutationFn: api.auth.forgotPassword });
  return (
    <AuthScreen title="Recuperar contraseña" intro="Te enviaremos un enlace para elegir una nueva.">
      <FormInput
        control={control}
        name="email"
        label="Correo"
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        autoCorrect={false}
      />
      {send.error && <Notice tone="danger">{errorMessage(send.error)}</Notice>}
      {send.isSuccess ? (
        <>
          <Notice tone="success">
            Si ese correo tiene cuenta, recibirás el enlace en unos minutos.
          </Notice>
          <Button label="Volver a entrar" onPress={() => router.back()} />
        </>
      ) : (
        <Button
          label="Enviar enlace"
          busy={send.isPending}
          onPress={() => void handleSubmit((v) => send.mutate(v.email))()}
        />
      )}
    </AuthScreen>
  );
}
