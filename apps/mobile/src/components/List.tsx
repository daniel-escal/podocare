import { Ionicons } from '@expo/vector-icons';
import { Children, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { IconName } from './Button';
import { Text } from './Text';
import { color, hairline, radius, space, TOUCH } from './theme';

export function Section({
  title,
  children,
  action,
}: {
  title?: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <View style={styles.section}>
      {title && (
        <View style={styles.sectionHead}>
          <Text variant="heading" style={styles.flex}>
            {title}
          </Text>
          {action}
        </View>
      )}
      {children}
    </View>
  );
}

/** Superficie con filas separadas por líneas finas. */
export function Group({ children }: { children: ReactNode }) {
  return (
    <View style={styles.group}>
      {Children.toArray(children).map((child, i) => (
        <View key={i} style={i > 0 && styles.divider}>
          {child}
        </View>
      ))}
    </View>
  );
}

interface RowProps {
  title: string;
  subtitle?: string | null;
  value?: string;
  icon?: IconName;
  onPress?: () => void;
  selected?: boolean;
  accessibilityLabel?: string;
}

export function Row({
  title,
  subtitle,
  value,
  icon,
  onPress,
  selected,
  accessibilityLabel,
}: RowProps) {
  const body = (
    <>
      {icon && <Ionicons name={icon} size={20} color={color.primary} />}
      <View style={styles.flex}>
        <Text variant="strong">{title}</Text>
        {!!subtitle && (
          <Text variant="small" tone="muted">
            {subtitle}
          </Text>
        )}
      </View>
      {!!value && (
        <Text variant="strong" tabular style={styles.value}>
          {value}
        </Text>
      )}
      {selected !== undefined ? (
        <Ionicons
          name={selected ? 'radio-button-on' : 'radio-button-off'}
          size={22}
          color={selected ? color.primary : color.borderStrong}
        />
      ) : (
        onPress && <Ionicons name="chevron-forward" size={18} color={color.borderStrong} />
      )}
    </>
  );
  if (!onPress) return <View style={styles.row}>{body}</View>;
  return (
    <Pressable
      accessibilityRole={selected === undefined ? 'button' : 'radio'}
      accessibilityState={selected === undefined ? undefined : { checked: selected }}
      accessibilityLabel={accessibilityLabel ?? [title, subtitle, value].filter(Boolean).join(', ')}
      onPress={onPress}
      style={({ pressed }) => [styles.row, (pressed || selected) && styles.active]}
    >
      {body}
    </Pressable>
  );
}

/** Pares etiqueta-valor de un resumen. */
export function Facts({ items }: { items: [string, string][] }) {
  return (
    <Group>
      {items.map(([label, value]) => (
        <View key={label} style={styles.fact} accessible accessibilityLabel={`${label}: ${value}`}>
          <Text variant="small" tone="muted">
            {label}
          </Text>
          <Text variant="strong" tabular>
            {value}
          </Text>
        </View>
      ))}
    </Group>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  section: { gap: space.md },
  sectionHead: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  group: {
    backgroundColor: color.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: color.border,
    overflow: 'hidden',
  },
  divider: { borderTopWidth: hairline, borderTopColor: color.border },
  row: {
    minHeight: TOUCH + 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
  },
  active: { backgroundColor: color.surfaceMuted },
  value: { flexShrink: 0 },
  fact: { paddingHorizontal: space.lg, paddingVertical: space.md },
});
