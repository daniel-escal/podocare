import { Stack } from 'expo-router';
import { stackOptions } from '@/components/navigation';
import { LargeText } from '@/components/Text';

export const unstable_settings = { anchor: 'welcome' };

export default function AuthLayout() {
  return (
    <LargeText value>
      <Stack screenOptions={stackOptions}>
        <Stack.Screen name="welcome" options={{ title: 'Inicio', headerShown: false }} />
        <Stack.Screen
          name="first-booking"
          options={{ title: 'Reservar cita', headerShown: false }}
        />
        <Stack.Screen name="login" options={{ title: 'Entrar' }} />
        <Stack.Screen name="register" options={{ title: 'Crear cuenta' }} />
        <Stack.Screen name="forgot-password" options={{ title: 'Recuperar contraseña' }} />
        <Stack.Screen
          name="terms"
          options={{ title: 'Privacidad y términos', presentation: 'modal' }}
        />
      </Stack>
    </LargeText>
  );
}
