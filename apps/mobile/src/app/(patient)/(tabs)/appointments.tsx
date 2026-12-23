import { router } from 'expo-router';
import { useState } from 'react';
import { AppointmentItem } from '@/components/AppointmentItem';
import { Button } from '@/components/Button';
import { Group } from '@/components/List';
import { Screen } from '@/components/Screen';
import { Segmented } from '@/components/Segmented';
import { Empty, Query } from '@/components/States';
import { Text } from '@/components/Text';
import { splitAppointments, useMyAppointments, useTimezone } from '@/lib/queries';

export default function Appointments() {
  const [tab, setTab] = useState<'upcoming' | 'history'>('upcoming');
  const tz = useTimezone();
  const query = useMyAppointments();
  return (
    <Screen safeTop onRefresh={query.refetch}>
      <Text variant="title">Mis citas</Text>
      <Segmented
        value={tab}
        onChange={setTab}
        options={[
          { value: 'upcoming', label: 'Próximas' },
          { value: 'history', label: 'Historial' },
        ]}
      />
      <Query query={query}>
        {({ items }) => {
          const list = splitAppointments(items)[tab];
          if (!list.length) {
            return tab === 'upcoming' ? (
              <Empty
                title="No tienes citas pendientes"
                message="Cuando reserves una, la verás aquí."
              >
                <Button label="Reservar cita" onPress={() => router.navigate('/book')} />
              </Empty>
            ) : (
              <Empty
                title="Sin historial"
                message="Aquí aparecerán tus citas pasadas y canceladas."
              />
            );
          }
          return (
            <Group>
              {list.map((a) => (
                <AppointmentItem
                  key={a.id}
                  audience="patient"
                  appointment={a}
                  timezone={tz}
                  onPress={() => router.push(`/appointment/${a.id}`)}
                />
              ))}
            </Group>
          );
        }}
      </Query>
    </Screen>
  );
}
