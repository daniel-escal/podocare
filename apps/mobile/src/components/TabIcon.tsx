import { Ionicons } from '@expo/vector-icons';
import { useWindowDimensions, type ColorValue } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { IconName } from './Button';
import { color, font } from './theme';

export const tabIcon = (name: IconName) =>
  function TabIcon({ color: tint, size }: { color: ColorValue; size: number }) {
    return (
      <Ionicons name={name} color={typeof tint === 'string' ? tint : color.textMuted} size={size} />
    );
  };

export function useTabOptions() {
  const { bottom } = useSafeAreaInsets();
  // Con letra grande la barra crece para que las etiquetas no se corten.
  const scale = Math.min(useWindowDimensions().fontScale, 1.4);
  return {
    headerShown: false,
    tabBarActiveTintColor: color.primary,
    tabBarInactiveTintColor: color.textMuted,
    tabBarStyle: {
      backgroundColor: color.surface,
      borderTopColor: color.border,
      height: Math.round(48 + 16 * scale) + bottom,
      paddingBottom: bottom + 4,
    },
    tabBarLabelStyle: { fontFamily: font.regular, fontSize: 12, lineHeight: 16 },
    sceneStyle: { backgroundColor: color.background },
  };
}
