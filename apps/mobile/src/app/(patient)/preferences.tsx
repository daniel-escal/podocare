import type { NotificationPreferences, NotificationPreferencesInput } from '@podocare/contracts';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { StyleSheet, Switch, View } from 'react-native';
import { Group } from '@/components/List';
import { Screen } from '@/components/Screen';
import { Notice } from '@/components/States';
import { Text } from '@/components/Text';
import { color, space } from '@/components/theme';
import { api, errorMessage } from '@/lib/api';
import { PUSH_MESSAGE, registerForPush } from '@/lib/push';
import { useSession, useUser } from '@/lib/session';

const OPTIONS: [keyof NotificationPreferences, string, string][] = [
  ['emailEnabled', 'Correo', 'Confirmaciones y cambios por email'],
  ['pushEnabled', 'Avisos en el móvil', 'Notificaciones push en este teléfono'],
  ['remindersEnabled', 'Recordatorios', 'Antes de cada cita'],
  ['announcementsEnabled', 'Novedades', 'Comunicados de la clínica'],
];

export default function Preferences() {
  const user = useUser();
  const { updateUser } = useSession();
  const [pushNote, setPushNote] = useState<string | null>(null);
  const save = useMutation({
    mutationFn: (input: NotificationPreferencesInput) => api.notifications.updatePreferences(input),
    onSuccess: (preferences) => updateUser({ ...user, preferences }),
  });
  const toggle = async (key: keyof NotificationPreferences, value: boolean) => {
    save.mutate({ [key]: value });
    if (key !== 'pushEnabled') return;
    setPushNote(null);
    if (!value) return;
    const status = await registerForPush({ ask: true });
    if (status !== 'registered') setPushNote(PUSH_MESSAGE[status]);
  };
  const values = { ...user.preferences, ...save.variables };

  return (
    <Screen safeBottom>
      <Group>
        {OPTIONS.map(([key, title, hint]) => (
          <View key={key} style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text variant="strong">{title}</Text>
              <Text variant="small" tone="muted">
                {hint}
              </Text>
            </View>
            <Switch
              accessibilityLabel={title}
              value={save.isError ? user.preferences[key] : values[key]}
              onValueChange={(v) => void toggle(key, v)}
              trackColor={{ true: color.primary, false: color.borderStrong }}
              thumbColor={color.surface}
              {...{ activeThumbColor: color.surface }}
            />
          </View>
        ))}
      </Group>
      {pushNote && <Notice tone="warning">{pushNote}</Notice>}
      {save.error && <Notice tone="danger">{errorMessage(save.error)}</Notice>}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.lg,
    minHeight: 64,
  },
});
