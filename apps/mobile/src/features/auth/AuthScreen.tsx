import type { ReactNode } from 'react';
import { View } from 'react-native';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { space } from '@/components/theme';

export function AuthScreen({
  title,
  intro,
  children,
}: {
  title: string;
  intro?: string;
  children: ReactNode;
}) {
  return (
    <Screen safeBottom>
      <View style={{ gap: space.sm }}>
        <Text variant="title">{title}</Text>
        {intro && <Text tone="muted">{intro}</Text>}
      </View>
      <View style={{ gap: space.lg }}>{children}</View>
    </Screen>
  );
}
