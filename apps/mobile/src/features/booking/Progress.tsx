import { View } from 'react-native';
import { Button } from '@/components/Button';
import { Text } from '@/components/Text';
import { space } from '@/components/theme';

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
      <Text variant="title">{title}</Text>
    </View>
  );
}
