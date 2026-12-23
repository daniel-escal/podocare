import { Tabs } from 'expo-router/js-tabs';
import { tabIcon, useTabOptions } from '@/components/TabIcon';

export default function PatientTabs() {
  const tabOptions = useTabOptions();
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
