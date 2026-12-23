import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { color, radius, space, TOUCH } from '@/components/theme';
import {
  addMonths,
  dayOfMonth,
  daysInMonth,
  longDate,
  monthLabel,
  monthStart,
  weekday,
} from '@/lib/dates';

interface Props {
  available: (date: string) => boolean;
  selected?: string;
  min: string;
  max: string;
  onSelect: (date: string) => void;
}
const WEEK = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

export function Calendar({
  available,
  selected,
  min,
  max,
  onSelect,
  initial,
}: Props & { initial?: string }) {
  const [month, setMonth] = useState(monthStart(selected ?? initial ?? min));
  const blanks = weekday(month) - 1;
  const days = Array.from(
    { length: daysInMonth(month) },
    (_, i) => `${month.slice(0, 8)}${String(i + 1).padStart(2, '0')}`,
  );
  const arrow = (dir: -1 | 1) => {
    const disabled = dir < 0 ? month <= monthStart(min) : month >= monthStart(max);
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={dir < 0 ? 'Mes anterior' : 'Mes siguiente'}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={() => setMonth(addMonths(month, dir))}
        style={[styles.arrow, disabled && styles.off]}
      >
        <Ionicons
          name={dir < 0 ? 'chevron-back' : 'chevron-forward'}
          size={22}
          color={color.primary}
        />
      </Pressable>
    );
  };
  return (
    <View style={styles.box}>
      <View style={styles.head}>
        {arrow(-1)}
        <Text variant="strong" style={styles.month}>
          {monthLabel(month)}
        </Text>
        {arrow(1)}
      </View>
      <View style={styles.grid}>
        {WEEK.map((d) => (
          <View key={d} style={styles.cell}>
            <Text variant="small" tone="muted" maxFontSizeMultiplier={1.3}>
              {d}
            </Text>
          </View>
        ))}
        {Array.from({ length: blanks }, (_, i) => (
          <View key={`b${i}`} style={styles.cell} />
        ))}
        {days.map((date) => {
          const enabled = date >= min && date <= max && available(date);
          const active = date === selected;
          return (
            <View key={date} style={styles.cell}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${longDate(date)}${enabled ? '' : ', sin huecos'}`}
                accessibilityState={{ disabled: !enabled, selected: active }}
                disabled={!enabled}
                onPress={() => onSelect(date)}
                style={[styles.day, enabled && styles.enabled, active && styles.selected]}
              >
                <Text
                  tabular
                  variant={enabled ? 'strong' : 'body'}
                  tone={active ? 'onPrimary' : enabled ? 'default' : 'muted'}
                  style={!enabled && styles.off}
                  maxFontSizeMultiplier={1.3}
                >
                  {dayOfMonth(date)}
                </Text>
              </Pressable>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    backgroundColor: color.surface,
    borderWidth: 1,
    borderColor: color.border,
    borderRadius: radius.md,
    padding: space.xs,
  },
  head: { flexDirection: 'row', alignItems: 'center' },
  month: { flex: 1, textAlign: 'center' },
  arrow: { width: TOUCH, height: TOUCH, alignItems: 'center', justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: {
    width: `${100 / 7}%`,
    minHeight: TOUCH,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 2,
  },
  day: {
    alignSelf: 'stretch',
    flex: 1,
    minHeight: TOUCH - 4,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.sm,
  },
  enabled: { backgroundColor: color.accentSoft },
  selected: { backgroundColor: color.primary },
  off: { opacity: 0.4 },
});
