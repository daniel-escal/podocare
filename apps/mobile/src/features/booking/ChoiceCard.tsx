import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { color, radius, space } from '@/components/theme';

/** Opción grande y separada de las demás, fácil de acertar con el dedo. */
export function ChoiceCard({
  title,
  detail,
  note,
  onPress,
}: {
  title: string;
  detail: string;
  note?: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[title, detail, note].filter(Boolean).join(', ')}
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.text}>
        <Text variant="heading">{title}</Text>
        <Text>{detail}</Text>
        {note && <Text variant="strong">{note}</Text>}
      </View>
      <Ionicons name="chevron-forward" size={26} color={color.primary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.lg,
    backgroundColor: color.surface,
    borderWidth: 1,
    borderColor: color.borderStrong,
    borderRadius: radius.md,
  },
  pressed: { backgroundColor: color.surfaceMuted },
  text: { flex: 1, gap: 2 },
});
