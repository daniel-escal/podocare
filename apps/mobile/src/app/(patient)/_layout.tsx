import { Stack } from 'expo-router';
import { stackOptions } from '@/components/navigation';
import { LargeText } from '@/components/Text';

export const unstable_settings = { anchor: '(tabs)' };

export default function PatientLayout() {
  return (
    <LargeText value>
      <Stack screenOptions={stackOptions}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false, title: 'Inicio' }} />
        <Stack.Screen name="appointment/[id]" options={{ title: 'Tu cita' }} />
        <Stack.Screen
          name="reschedule/[id]"
          options={{ title: 'Cambiar cita', presentation: 'modal' }}
        />
        <Stack.Screen name="booked/[id]" options={{ headerShown: false, presentation: 'modal' }} />
        <Stack.Screen name="notifications" options={{ title: 'Notificaciones' }} />
        <Stack.Screen name="personal" options={{ title: 'Datos personales' }} />
        <Stack.Screen name="preferences" options={{ title: 'Avisos' }} />
        <Stack.Screen name="privacy" options={{ title: 'Privacidad' }} />
        <Stack.Screen name="legal" options={{ title: 'Privacidad y términos' }} />
      </Stack>
    </LargeText>
  );
}
