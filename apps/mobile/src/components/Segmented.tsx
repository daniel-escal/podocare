import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from './Text';
import { color, radius, space, TOUCH } from './theme';

export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <View style={styles.bar} accessibilityRole="tablist">
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            aria-selected={selected}
            onPress={() => onChange(o.value)}
            style={[styles.item, selected && styles.selected]}
          >
            <Text
              variant={selected ? 'strong' : 'body'}
              tone={selected ? 'primary' : 'muted'}
              style={styles.label}
            >
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    backgroundColor: color.surfaceMuted,
    borderRadius: radius.md,
    padding: space.xs,
    gap: space.xs,
  },
  item: {
    flex: 1,
    minHeight: TOUCH,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.sm,
  },
  selected: { backgroundColor: color.surface },
  label: { textAlign: 'center' },
});
