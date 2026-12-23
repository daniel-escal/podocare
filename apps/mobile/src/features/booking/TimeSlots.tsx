import { formatTime, type AvailabilitySlot } from '@podocare/contracts';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { color, radius, space, TOUCH } from '@/components/theme';

interface Props {
  slots: AvailabilitySlot[];
  timezone: string;
  selected?: string;
  onSelect: (slot: AvailabilitySlot) => void;
}

export function TimeSlots({ slots, timezone, selected, onSelect }: Props) {
  const morning = slots.filter((s) => formatTime(s.startsAt, timezone) < '14:00');
  const groups = [
    { title: 'Mañana', items: morning },
    { title: 'Tarde', items: slots.filter((s) => !morning.includes(s)) },
  ];
  return (
    <View style={{ gap: space.xl }}>
      {groups
        .filter((g) => g.items.length)
        .map((g) => (
          <View key={g.title} style={{ gap: space.sm }}>
            <Text variant="strong">{g.title}</Text>
            <View style={styles.grid}>
              {g.items.map((s) => {
                const active = s.startsAt === selected;
                return (
                  <Pressable
                    key={s.startsAt}
                    accessibilityRole="button"
                    accessibilityLabel={`A las ${formatTime(s.startsAt, timezone)}`}
                    accessibilityState={{ selected: active }}
                    onPress={() => onSelect(s)}
                    style={({ pressed }) => [
                      styles.slot,
                      pressed && styles.pressed,
                      active && styles.selected,
                    ]}
                  >
                    <Text variant="strong" tabular tone={active ? 'onPrimary' : 'default'}>
                      {formatTime(s.startsAt, timezone)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  slot: {
    width: '23%',
    minWidth: 76,
    minHeight: TOUCH + 4,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: color.borderStrong,
    backgroundColor: color.surface,
  },
  pressed: { backgroundColor: color.surfaceMuted },
  selected: { backgroundColor: color.primary, borderColor: color.primary },
});
