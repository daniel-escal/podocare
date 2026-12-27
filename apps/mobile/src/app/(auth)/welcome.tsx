import { router, useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/Button';
import { Text } from '@/components/Text';
import { color, radius, space } from '@/components/theme';
import { setHandoff } from '@/features/booking/handoff';
import icon from '../../../assets/icon.png';

export default function Welcome() {
  const insets = useSafeAreaInsets();
  // Quien vuelve aquí ha dejado la reserva a medias: no se retoma en otro momento.
  useFocusEffect(useCallback(() => setHandoff(null), []));
  return (
    <View
      style={[
        styles.root,
        { paddingTop: insets.top + space.xxl, paddingBottom: insets.bottom + space.lg },
      ]}
    >
      <View style={styles.main}>
        <Image source={icon} style={styles.logo} accessibilityIgnoresInvertColors alt="" />
        <Text variant="title">PodoCare</Text>
        <Text tone="muted">Pide tu cita de podología en tres pasos.</Text>
      </View>
      <View style={styles.actions}>
        <Button label="Reservar cita" onPress={() => router.push('/first-booking')} />
        <Button label="Ya tengo cuenta" variant="secondary" onPress={() => router.push('/login')} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: color.background,
    paddingHorizontal: space.xl,
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
  },
  main: { flex: 1, justifyContent: 'center', gap: space.md },
  logo: { width: 72, height: 72, borderRadius: radius.lg },
  actions: { gap: space.md },
});
