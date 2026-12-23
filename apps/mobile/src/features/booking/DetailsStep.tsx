import { zodResolver } from '@hookform/resolvers/zod';
import { updateMyProfileSchema } from '@podocare/contracts';
import { useForm } from 'react-hook-form';
import { View } from 'react-native';
import { Button } from '@/components/Button';
import { Notice } from '@/components/States';
import { Text } from '@/components/Text';
import { FormInput } from '@/components/TextField';
import { space } from '@/components/theme';
import { useSaveProfile } from '@/features/profile/useSaveProfile';

export function DetailsStep({ onDone }: { onDone: () => void }) {
  const { user, save, error, busy } = useSaveProfile();
  const { control, handleSubmit, formState } = useForm({
    resolver: zodResolver(updateMyProfileSchema),
    defaultValues: { firstName: user.firstName, lastName: user.lastName, phone: user.phone ?? '' },
  });
  const submit = handleSubmit(async (values) => {
    if (!formState.isDirty || (await save(values))) onDone();
  });
  return (
    <View style={{ gap: space.lg }}>
      <Text tone="muted">Comprueba que podemos localizarte. Te escribiremos a {user.email}.</Text>
      <FormInput control={control} name="firstName" label="Nombre" autoComplete="given-name" />
      <FormInput control={control} name="lastName" label="Apellidos" autoComplete="family-name" />
      <FormInput
        control={control}
        name="phone"
        label="Teléfono"
        keyboardType="phone-pad"
        autoComplete="tel"
      />
      {error && <Notice tone="danger">{error}</Notice>}
      <Button label="Continuar" busy={busy} onPress={() => void submit()} />
    </View>
  );
}
