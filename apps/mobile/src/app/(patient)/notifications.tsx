import { formatShortDate, formatTime, type AppNotification } from '@podocare/contracts';
import { useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Button } from '@/components/Button';
import { Group, Row } from '@/components/List';
import { Screen } from '@/components/Screen';
import { Empty, Query } from '@/components/States';
import { api } from '@/lib/api';
import { useNotifications, useTimezone } from '@/lib/queries';

export default function Notifications() {
  const query = useNotifications();
  const tz = useTimezone();
  const readAll = useMutation({
    mutationFn: api.notifications.markAllRead,
    onSettled: () => query.refetch(),
  });
  const read = useMutation({
    mutationFn: api.notifications.markRead,
    onSettled: () => query.refetch(),
  });
  const open = (n: AppNotification) => {
    if (!n.readAt) read.mutate(n.id);
    if (n.appointmentId) router.push(`/appointment/${n.appointmentId}`);
  };
  return (
    <Screen safeBottom onRefresh={query.refetch}>
      <Query query={query}>
        {({ items, unread }) =>
          items.length ? (
            <>
              {unread > 0 && (
                <Button
                  label="Marcar todo como leído"
                  variant="secondary"
                  busy={readAll.isPending}
                  onPress={() => readAll.mutate()}
                />
              )}
              <Group>
                {items.map((n) => (
                  <Row
                    key={n.id}
                    icon={n.readAt ? 'mail-open-outline' : 'mail-unread-outline'}
                    title={n.title}
                    subtitle={`${n.body}\n${formatShortDate(n.createdAt, tz)}, ${formatTime(n.createdAt, tz)}`}
                    accessibilityLabel={`${n.readAt ? '' : 'Sin leer. '}${n.title}. ${n.body}`}
                    onPress={() => open(n)}
                  />
                ))}
              </Group>
            </>
          ) : (
            <Empty
              icon="notifications-outline"
              title="No tienes notificaciones"
              message="Aquí verás confirmaciones, cambios y recordatorios."
            />
          )
        }
      </Query>
    </Screen>
  );
}
