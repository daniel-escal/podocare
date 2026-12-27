import { Ionicons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { color, radius, space } from '@/components/theme';

/** Opción grande y separada de las demás, fácil de acertar con el dedo. */
export function ChoiceCard({
  title,
  detail,
  note,
  children,
  onPress,
}: {
  title: string;
  detail: string;
  note?: string;
  /** Sustituye a los textos cuando hace falta otro dibujo. */
  children?: ReactNode;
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
        {children ?? (
          <>
            <Text variant="heading">{title}</Text>
            <Text>{detail}</Text>
            {note && <Text variant="heading">{note}</Text>}
          </>
        )}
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
    backgroundColor: color.sand,
    borderRadius: radius.lg,
  },
  pressed: { backgroundColor: color.sandStrong },
  text: { flex: 1, gap: 2 },
});
