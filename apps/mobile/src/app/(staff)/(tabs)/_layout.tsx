import { Tabs } from 'expo-router/js-tabs';
import { tabIcon, useTabOptions } from '@/components/TabIcon';

export default function StaffTabs() {
  const tabOptions = useTabOptions();
  return (
    <Tabs screenOptions={tabOptions}>
      <Tabs.Screen name="today" options={{ title: 'Hoy', tabBarIcon: tabIcon('today-outline') }} />
      <Tabs.Screen
        name="agenda"
        options={{ title: 'Agenda', tabBarIcon: tabIcon('calendar-outline') }}
      />
      <Tabs.Screen
        name="availability"
        options={{ title: 'Disponibilidad', tabBarIcon: tabIcon('time-outline') }}
      />
      <Tabs.Screen
        name="account"
        options={{ title: 'Perfil', tabBarIcon: tabIcon('person-outline') }}
      />
    </Tabs>
  );
}
