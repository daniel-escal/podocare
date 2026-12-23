import { zodResolver } from '@hookform/resolvers/zod';
import { updateMyProfileSchema } from '@podocare/contracts';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/Button';
import { Screen } from '@/components/Screen';
import { Notice } from '@/components/States';
import { Text } from '@/components/Text';
import { FormInput } from '@/components/TextField';
import { useSaveProfile } from '@/features/profile/useSaveProfile';

export default function Personal() {
  const { user, save, saved, busy, error } = useSaveProfile();
  const { control, handleSubmit } = useForm({
    resolver: zodResolver(updateMyProfileSchema),
    defaultValues: { firstName: user.firstName, lastName: user.lastName, phone: user.phone ?? '' },
  });
  return (
    <Screen safeBottom>
      <FormInput control={control} name="firstName" label="Nombre" autoComplete="given-name" />
      <FormInput control={control} name="lastName" label="Apellidos" autoComplete="family-name" />
      <FormInput
        control={control}
        name="phone"
        label="Teléfono"
        keyboardType="phone-pad"
        autoComplete="tel"
      />
      <Text variant="small" tone="muted">
        Correo: {user.email}. Para cambiarlo, contacta con la clínica.
      </Text>
      {error && <Notice tone="danger">{error}</Notice>}
      {saved && <Notice tone="success">Datos guardados</Notice>}
      <Button label="Guardar datos" busy={busy} onPress={() => void handleSubmit(save)()} />
    </Screen>
  );
}
