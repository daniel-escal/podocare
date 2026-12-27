import { View } from 'react-native';
import { Button } from '@/components/Button';
import { Text } from '@/components/Text';
import { color, space } from '@/components/theme';

/** «Volver», en qué paso estás y la única pregunta de la pantalla. */
export function Progress({
  step,
  title,
  onBack,
}: {
  step: number;
  title: string;
  onBack?: () => void;
}) {
  return (
    <View style={{ gap: space.xs }}>
      {onBack && (
        <View style={{ alignItems: 'flex-start', marginLeft: -space.sm }}>
          <Button label="Volver" icon="chevron-back" variant="link" onPress={onBack} />
        </View>
      )}
      <Text variant="small" tone="muted">{`Paso ${step} de 3`}</Text>
      <View style={{ flexDirection: 'row', gap: space.sm, marginBottom: space.sm }}>
        {[1, 2, 3].map((n) => (
          <View
            key={n}
            style={{
              flex: 1,
              height: 8,
              borderRadius: 4,
              backgroundColor: n <= step ? color.primary : color.border,
            }}
          />
        ))}
      </View>
      <Text variant="title">{title}</Text>
    </View>
  );
}
