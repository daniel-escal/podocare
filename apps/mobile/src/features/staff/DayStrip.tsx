import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { color, radius, space, TOUCH } from '@/components/theme';
import { addDays, dayOfMonth, longDate, monthLabel, monthStart, weekStart } from '@/lib/dates';

const WEEK = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

export function DayStrip({
  selected,
  today,
  onSelect,
}: {
  selected: string;
  today: string;
  onSelect: (date: string) => void;
}) {
  const start = weekStart(selected);
  const arrow = (dir: -1 | 1) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={dir < 0 ? 'Semana anterior' : 'Semana siguiente'}
      onPress={() => onSelect(addDays(selected, dir * 7))}
      style={styles.arrow}
    >
      <Ionicons
        name={dir < 0 ? 'chevron-back' : 'chevron-forward'}
        size={22}
        color={color.primary}
      />
    </Pressable>
  );
  return (
    <View style={{ gap: space.xs }}>
      <View style={styles.head}>
        {arrow(-1)}
        <Text variant="strong" style={styles.month}>
          {monthLabel(monthStart(selected))}
        </Text>
        {arrow(1)}
      </View>
      <View style={styles.days}>
        {WEEK.map((letter, i) => {
          const date = addDays(start, i);
          const active = date === selected;
          return (
            <Pressable
              key={date}
              accessibilityRole="button"
              accessibilityLabel={`${longDate(date)}${date === today ? ', hoy' : ''}`}
              accessibilityState={{ selected: active }}
              onPress={() => onSelect(date)}
              style={[styles.day, date === today && styles.today, active && styles.selected]}
            >
              <Text
                variant="small"
                tone={active ? 'onPrimary' : 'muted'}
                maxFontSizeMultiplier={1.3}
              >
                {letter}
              </Text>
              <Text
                variant="strong"
                tabular
                tone={active ? 'onPrimary' : 'default'}
                maxFontSizeMultiplier={1.3}
              >
                {dayOfMonth(date)}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center' },
  month: { flex: 1, textAlign: 'center' },
  arrow: { width: TOUCH, height: TOUCH, alignItems: 'center', justifyContent: 'center' },
  days: { flexDirection: 'row', gap: space.xs },
  day: {
    flex: 1,
    minHeight: 56,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: color.border,
    backgroundColor: color.surface,
  },
  today: { borderColor: color.primary, borderWidth: 2 },
  selected: { backgroundColor: color.primary, borderColor: color.primary },
});
