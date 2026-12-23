import { fullName } from '@podocare/contracts';
import { router } from 'expo-router';
import { AppointmentItem } from '@/components/AppointmentItem';
import { Highlight } from '@/components/Highlight';
import { Group, Section } from '@/components/List';
import { Screen } from '@/components/Screen';
import { Empty, Query } from '@/components/States';
import { Text } from '@/components/Text';
import { useDayAgenda } from '@/features/staff/useDayAgenda';
import { longDate, todayIn } from '@/lib/dates';
import { useTimezone } from '@/lib/queries';
import { useUser } from '@/lib/session';

export default function Today() {
  const user = useUser();
  const tz = useTimezone();
  const today = todayIn(tz);
  const query = useDayAgenda(today);
  const desk = user.role !== 'PODIATRIST';
  return (
    <Screen safeTop onRefresh={query.refetch}>
      <Section>
        <Text variant="title">Hoy</Text>
        <Text tone="muted">{longDate(today)}</Text>
      </Section>
      <Query query={query}>
        {({ items }) => {
          const list = items.filter((a) => a.status !== 'CANCELLED');
          const next = list.find(
            (a) => a.status === 'CONFIRMED' && Date.parse(a.endsAt) > query.dataUpdatedAt,
          );
          if (!list.length)
            return <Empty title="Sin citas hoy" message="Cuando haya reservas aparecerán aquí." />;
          return (
            <>
              {next && (
                <Highlight
                  label={
                    Date.parse(next.startsAt) <= query.dataUpdatedAt ? 'En curso' : 'Siguiente'
                  }
                  startsAt={next.startsAt}
                  timezone={tz}
                  title={fullName(next.patient)}
                  subtitle={
                    desk
                      ? `${next.service.name} · ${fullName(next.professional)}`
                      : next.service.name
                  }
                  onPress={() => router.push(`/visit/${next.id}`)}
                />
              )}
              <Section title={`${list.length} ${list.length === 1 ? 'cita' : 'citas'}`}>
                <Group>
                  {list.map((a) => (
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
              </Section>
            </>
          );
        }}
      </Query>
    </Screen>
  );
}
