import { QueryClientProvider } from '@tanstack/react-query';
import { router, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { stackOptions } from '@/components/navigation';
import { ErrorState } from '@/components/States';
import { color } from '@/components/theme';
import { listenNotificationTaps, registerForPush } from '@/lib/push';
import { createQueryClient } from '@/lib/queries';
import { isStaff, SessionProvider, useSession } from '@/lib/session';
import { ApiError } from '@podocare/api-client';

export default function RootLayout() {
  const [queryClient] = useState(createQueryClient);
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <SessionProvider>
          <StatusBar style="dark" />
          <RootNavigator />
        </SessionProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}

function RootNavigator() {
  const { status, user, retry } = useSession();
  const role = user?.role;

  useEffect(() => {
    if (!role) return;
    void registerForPush({ ask: false });
    return listenNotificationTaps((id) =>
      router.push(isStaff(role) ? `/visit/${id}` : `/appointment/${id}`),
    );
  }, [role]);

  if (status !== 'ready') {
    return (
      <View style={{ flex: 1, justifyContent: 'center', backgroundColor: color.background }}>
        {status === 'loading' ? (
          <ActivityIndicator size="large" color={color.primary} accessibilityLabel="Cargando" />
        ) : (
          <ErrorState
            error={
              new ApiError(0, 'NETWORK', 'No hay conexión con el servidor. Inténtalo de nuevo.')
            }
            onRetry={retry}
          />
        )}
      </View>
    );
  }
  return (
    <Stack screenOptions={stackOptions}>
      <Stack.Protected guard={!user}>
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
      </Stack.Protected>
      <Stack.Protected guard={role === 'PATIENT'}>
        <Stack.Screen name="(patient)" options={{ headerShown: false }} />
      </Stack.Protected>
      <Stack.Protected guard={!!role && isStaff(role)}>
        <Stack.Screen name="(staff)" options={{ headerShown: false }} />
      </Stack.Protected>
      <Stack.Protected guard={!!user}>
        <Stack.Screen name="change-password" options={{ title: 'Cambiar contraseña' }} />
      </Stack.Protected>
    </Stack>
  );
}
