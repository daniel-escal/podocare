import { Image, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import wave from '../../assets/wave.png';
import { color } from './theme';

export const WAVE = 34;

/** Mar en lo alto de las pantallas del paciente. Cubre también la barra de estado. */
export function Wave() {
  const { top } = useSafeAreaInsets();
  return (
    <View style={styles.box} pointerEvents="none">
      <View style={{ height: top, backgroundColor: color.accent }} />
      <Image source={wave} style={styles.wave} resizeMode="stretch" alt="" />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { position: 'absolute', top: 0, left: 0, right: 0 },
  wave: { width: '100%', height: WAVE },
});
