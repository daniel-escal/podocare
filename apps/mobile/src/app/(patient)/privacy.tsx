import { zodResolver } from '@hookform/resolvers/zod';
import { deleteAccountSchema } from '@podocare/contracts';
import { useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Share } from 'react-native';
import { Button } from '@/components/Button';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Section } from '@/components/List';
import { Screen } from '@/components/Screen';
import { Notice } from '@/components/States';
import { Text } from '@/components/Text';
import { FormInput } from '@/components/TextField';
import { api, errorMessage } from '@/lib/api';
import { useSession } from '@/lib/session';

export default function Privacy() {
  const { forget } = useSession();
  const [deleting, setDeleting] = useState(false);
  const [manual, setManual] = useState<string | null>(null);
  const { control, handleSubmit, reset } = useForm({
    resolver: zodResolver(deleteAccountSchema),
    defaultValues: { password: '' },
  });
  const exportData = useMutation({
    mutationFn: async () => {
      setManual(null);
      const json = JSON.stringify(await api.patients.exportMe(), null, 2);
      // Sin hoja de compartir (algunos navegadores), se muestran para copiarlos.
      await Share.share({ title: 'Mis datos de PodoCare', message: json }).catch(() =>
        setManual(json),
      );
    },
  });
  const remove = useMutation({ mutationFn: api.auth.deleteAccount, onSuccess: forget });
  const close = () => {
    setDeleting(false);
    reset();
    remove.reset();
  };

  return (
    <Screen safeBottom>
      <Button
        label="Leer privacidad y términos"
        variant="secondary"
        onPress={() => router.push('/legal')}
      />
      <Section title="Tus datos">
        <Text tone="muted">Descarga una copia de tu perfil y tus citas.</Text>
        {exportData.error && <Notice tone="danger">{errorMessage(exportData.error)}</Notice>}
        <Button
          label="Exportar mis datos"
          icon="share-outline"
          variant="secondary"
          busy={exportData.isPending}
          onPress={() => exportData.mutate()}
        />
        {manual && (
          <Text selectable variant="small">
            {manual}
          </Text>
        )}
      </Section>
      <Section title="Borrar cuenta">
        <Text tone="muted">
          Se cancelan tus citas futuras y tus datos personales se anonimizan. No se puede deshacer.
        </Text>
        <Button label="Borrar mi cuenta" variant="danger" onPress={() => setDeleting(true)} />
      </Section>
      <ConfirmDialog
        visible={deleting}
        title="¿Borrar tu cuenta?"
        message="Escribe tu contraseña para confirmarlo. No se puede deshacer."
        confirmLabel="Borrar mi cuenta"
        cancelLabel="Conservar cuenta"
        destructive
        busy={remove.isPending}
        error={remove.error ? errorMessage(remove.error) : null}
        onCancel={close}
        onConfirm={() => void handleSubmit((v) => remove.mutate(v.password))()}
      >
        <FormInput
          control={control}
          name="password"
          label="Contraseña"
          secureTextEntry
          autoComplete="current-password"
        />
      </ConfirmDialog>
    </Screen>
  );
}
