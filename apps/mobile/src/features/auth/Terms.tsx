import { View } from 'react-native';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { space } from '@/components/theme';

const SECTIONS: [string, string][] = [
  ['Qué datos guardamos', 'Nombre, apellidos, correo, teléfono y el historial de tus citas.'],
  [
    'Para qué',
    'Para gestionar tus citas y avisarte de cambios. Los avisos opcionales puedes desactivarlos en tu perfil.',
  ],
  ['Quién los ve', 'El personal de la clínica que te atiende o gestiona la agenda.'],
  [
    'Tus derechos',
    'Desde Perfil puedes exportar tus datos o borrar tu cuenta. Para rectificarlos o resolver dudas, contacta con la clínica.',
  ],
  [
    'Términos de uso',
    'Las citas se pueden cambiar o cancelar desde la app dentro del plazo que marca la clínica. Fuera de plazo, llama.',
  ],
];

export function Terms() {
  return (
    <Screen safeBottom>
      <Text variant="small" tone="muted">
        Texto de demostración. La clínica debe sustituirlo por su política revisada antes de
        publicar la app.
      </Text>
      {SECTIONS.map(([title, body]) => (
        <View key={title} style={{ gap: space.xs }}>
          <Text variant="heading">{title}</Text>
          <Text>{body}</Text>
        </View>
      ))}
    </Screen>
  );
}
