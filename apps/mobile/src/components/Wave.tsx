import { Image, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import franja from '../../assets/franja.png';

export const WAVE = 44;

/** Orilla en lo alto de las pantallas del paciente. Cubre también la barra de estado. */
export function Wave() {
  const { top } = useSafeAreaInsets();
  return (
    <View style={[styles.box, { height: top + WAVE }]} pointerEvents="none">
      <View style={styles.photo}>
        <Image source={franja} style={styles.fill} resizeMode="stretch" alt="" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { position: 'absolute', top: 0, left: 0, right: 0, overflow: 'hidden' },
  // Se ancla abajo: si sobra foto, se pierde mar y nunca el borde de la espuma.
  photo: { position: 'absolute', bottom: 0, width: '100%', aspectRatio: 1290 / 420 },
  fill: { width: '100%', height: '100%' },
});
