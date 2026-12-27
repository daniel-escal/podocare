import { router } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { useEffect } from 'react';
import { tabIcon, useTabOptions } from '@/components/TabIcon';
import { takeHandoff } from '@/features/booking/handoff';

export default function PatientTabs() {
  const tabOptions = useTabOptions();
  // Sigue la reserva que empezó antes de tener cuenta o de entrar.
  useEffect(() => {
    const next = takeHandoff();
    if (!next) return;
    if ('booked' in next) router.push(`/booked/${next.booked}`);
    else router.navigate({ pathname: '/book', params: { ...next.draft } });
  }, []);
  return (
    <Tabs screenOptions={tabOptions}>
      <Tabs.Screen
        name="index"
        options={{ title: 'Inicio', tabBarIcon: tabIcon('home-outline') }}
      />
      <Tabs.Screen
        name="book"
        options={{ title: 'Reservar', tabBarIcon: tabIcon('add-circle-outline') }}
      />
      <Tabs.Screen
        name="appointments"
        options={{ title: 'Mis citas', tabBarIcon: tabIcon('calendar-outline') }}
      />
      <Tabs.Screen
        name="profile"
        options={{ title: 'Perfil', tabBarIcon: tabIcon('person-outline') }}
      />
    </Tabs>
  );
}
