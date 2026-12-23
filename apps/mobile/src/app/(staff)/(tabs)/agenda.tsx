import { router } from 'expo-router';
import { useState } from 'react';
import { AppointmentItem } from '@/components/AppointmentItem';
import { Group, Section } from '@/components/List';
import { Screen } from '@/components/Screen';
import { Empty, Query } from '@/components/States';
import { Text } from '@/components/Text';
import { DayStrip } from '@/features/staff/DayStrip';
import { useDayAgenda } from '@/features/staff/useDayAgenda';
import { longDate, todayIn } from '@/lib/dates';
import { useTimezone } from '@/lib/queries';
import { useUser } from '@/lib/session';

export default function Agenda() {
  const tz = useTimezone();
  const today = todayIn(tz);
  const [date, setDate] = useState(today);
  const query = useDayAgenda(date);
  const desk = useUser().role !== 'PODIATRIST';
  return (
    <Screen safeTop onRefresh={query.refetch}>
      <Text variant="title">Agenda</Text>
      <DayStrip selected={date} today={today} onSelect={setDate} />
      <Section title={longDate(date)}>
        <Query query={query}>
          {({ items }) =>
            items.length ? (
              <Group>
                {items.map((a) => (
                  <AppointmentItem
                    key={a.id}
                    audience="staff"
                    showProfessional={desk}
                    appointment={a}
                    timezone={tz}
                    onPress={() => router.push(`/visit/${a.id}`)}
                  />
                ))}
              </Group>
            ) : (
              <Empty title="Sin citas este día" />
            )
          }
        </Query>
      </Section>
    </Screen>
  );
}
