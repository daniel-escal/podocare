import { zodResolver } from '@hookform/resolvers/zod';
import { changePasswordSchema } from '@podocare/contracts';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/Button';
import { Screen } from '@/components/Screen';
import { Notice } from '@/components/States';
import { FormInput } from '@/components/TextField';
import { api, errorMessage } from '@/lib/api';

export default function ChangePassword() {
  const { control, handleSubmit, reset } = useForm({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: '', newPassword: '' },
  });
  const change = useMutation({
    mutationFn: (v: { currentPassword: string; newPassword: string }) =>
      api.auth.changePassword(v.currentPassword, v.newPassword),
    onSuccess: () => reset(),
  });
  return (
    <Screen safeBottom>
      <FormInput
        control={control}
        name="currentPassword"
        label="Contraseña actual"
        secureTextEntry
        autoComplete="current-password"
      />
      <FormInput
        control={control}
        name="newPassword"
        label="Nueva contraseña"
        secureTextEntry
        autoComplete="new-password"
        hint="Al menos 10 caracteres"
      />
      {change.error && <Notice tone="danger">{errorMessage(change.error)}</Notice>}
      {change.isSuccess && <Notice tone="success">Contraseña cambiada</Notice>}
      <Button
        label="Cambiar contraseña"
        busy={change.isPending}
        onPress={() => void handleSubmit((v) => change.mutate(v))()}
      />
    </Screen>
  );
}
