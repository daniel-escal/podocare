import { router, useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/Button';
import { Text } from '@/components/Text';
import { color, space } from '@/components/theme';
import { setHandoff } from '@/features/booking/handoff';
import orilla from '../../../assets/orilla.jpg';

export default function Welcome() {
  const insets = useSafeAreaInsets();
  // Quien vuelve aquí ha dejado la reserva a medias: no se retoma en otro momento.
  useFocusEffect(useCallback(() => setHandoff(null), []));
  return (
    <View style={[styles.root, { paddingBottom: insets.bottom + space.xl }]}>
      <Image source={orilla} style={styles.photo} resizeMode="cover" alt="" />
      <View style={styles.main}>
        <Text variant="title" style={styles.title}>
          Cuida tus pies
        </Text>
        <Text>Pide tu cita en la clínica PodoCare. Son tres pasos.</Text>
        <View style={styles.actions}>
          <Button label="Reservar cita" onPress={() => router.push('/first-booking')} />
          <Button
            label="Ya tengo cuenta"
            variant="secondary"
            onPress={() => router.push('/login')}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end', backgroundColor: color.sand },
  photo: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  main: {
    paddingHorizontal: space.xl,
    paddingTop: space.lg,
    gap: space.sm,
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
  },
  title: { fontSize: 40, lineHeight: 46 },
  actions: { gap: space.md, marginTop: space.lg },
});
