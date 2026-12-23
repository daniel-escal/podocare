import { ROLE_LABEL } from '@podocare/contracts';
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { Button } from '@/components/Button';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { useSession, useUser } from '@/lib/session';

/** Cabecera y cierre de sesión comunes a pacientes y personal. */
export function ProfileMenu({ children }: { children: ReactNode }) {
  const user = useUser();
  const { signOut } = useSession();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <Screen safeTop>
      <View>
        <Text variant="title">{`${user.firstName} ${user.lastName}`}</Text>
        <Text tone="muted">
          {user.role === 'PATIENT' ? user.email : `${ROLE_LABEL[user.role]} · ${user.email}`}
        </Text>
      </View>
      {children}
      <Button
        label="Cerrar sesión"
        variant="secondary"
        icon="log-out-outline"
        onPress={() => setConfirming(true)}
      />
      <ConfirmDialog
        visible={confirming}
        title="¿Cerrar sesión?"
        confirmLabel="Cerrar sesión"
        busy={busy}
        onCancel={() => setConfirming(false)}
        onConfirm={() => {
          setBusy(true);
          void signOut();
        }}
      />
    </Screen>
  );
}
export const goToPassword = () => router.push('/change-password');
