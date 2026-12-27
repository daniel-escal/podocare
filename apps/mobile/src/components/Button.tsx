import { Ionicons } from '@expo/vector-icons';
import { use, type ComponentProps } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { LargeText, Text } from './Text';
import { color, radius, space, TOUCH } from './theme';

export type IconName = ComponentProps<typeof Ionicons>['name'];
interface Props {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'link';
  icon?: IconName;
  busy?: boolean;
  disabled?: boolean;
  accessibilityHint?: string;
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  icon,
  busy,
  disabled,
  accessibilityHint,
}: Props) {
  const off = disabled || busy;
  const patient = use(LargeText);
  const fg =
    variant === 'primary' ? color.onPrimary : variant === 'danger' ? color.danger : color.primary;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!off, busy: !!busy }}
      disabled={off}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        styles[variant],
        patient && variant === 'primary' && styles.action,
        pressed &&
          (variant !== 'primary'
            ? styles.pressed
            : patient
              ? styles.actionPressed
              : styles.primaryPressed),
        patient && variant !== 'link' && styles.tall,
        off && styles.off,
      ]}
    >
      {busy ? (
        <ActivityIndicator color={fg} />
      ) : (
        <View style={styles.content}>
          {icon && <Ionicons name={icon} size={18} color={fg} />}
          <Text variant="strong" style={[styles.label, { color: fg }]}>
            {label}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 50,
    borderRadius: radius.md,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  primary: { backgroundColor: color.primary },
  primaryPressed: { backgroundColor: color.primaryPressed },
  action: { backgroundColor: color.action },
  actionPressed: { backgroundColor: color.actionPressed },
  tall: { minHeight: 58 },
  secondary: { backgroundColor: color.surface, borderColor: color.borderStrong },
  danger: { backgroundColor: color.surface, borderColor: color.danger },
  link: { minHeight: TOUCH, paddingHorizontal: space.sm },
  pressed: { backgroundColor: color.surfaceMuted },
  off: { opacity: 0.5 },
  content: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  label: { textAlign: 'center', flexShrink: 1 },
});
