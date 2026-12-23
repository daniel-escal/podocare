import { Stack } from 'expo-router';
import { stackOptions } from '@/components/navigation';

export const unstable_settings = { anchor: '(tabs)' };

export default function StaffLayout() {
  return (
    <Stack screenOptions={stackOptions}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false, title: 'Hoy' }} />
      <Stack.Screen name="visit/[id]" options={{ title: 'Cita' }} />
      <Stack.Screen name="block" options={{ title: 'Bloquear horas', presentation: 'modal' }} />
    </Stack>
  );
}
