import { View } from 'react-native';
import { Button } from '@/components/Button';
import { Footprint } from '@/components/Footprint';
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
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
        {[1, 2, 3].map((n) => (
          <Footprint
            key={n}
            size={38}
            tint={n <= step ? color.action : color.borderStrong}
            opacity={n <= step ? 1 : 0.35}
          />
        ))}
        <Text
          variant="small"
          tone="muted"
          style={{ marginLeft: space.xs }}
        >{`Paso ${step} de 3`}</Text>
      </View>
      <Text variant="title">{title}</Text>
    </View>
  );
}
