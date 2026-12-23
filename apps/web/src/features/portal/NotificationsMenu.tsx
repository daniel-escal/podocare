import { formatShortDate, type AppNotification } from '@podocare/contracts';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { api } from '@/lib/api';
import { useClinic } from '@/lib/session';
import { cn } from '@/lib/utils';
import { ErrorState, ListSkeleton, tall } from './ui';

export function NotificationsMenu() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const timezone = useClinic().data?.timezone ?? 'Europe/Madrid';
  const list = useQuery({
    queryKey: ['notifications'],
    queryFn: api.notifications.list,
    refetchInterval: 60_000,
  });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['notifications'] });
  const markRead = useMutation({ mutationFn: api.notifications.markRead, onSuccess: refresh });
  const markAll = useMutation({ mutationFn: api.notifications.markAllRead, onSuccess: refresh });
  const unread = list.data?.unread ?? 0;

  function openItem(n: AppNotification) {
    if (!n.readAt) markRead.mutate(n.id);
    if (n.appointmentId) {
      setOpen(false);
      void navigate('/mis-citas');
    }
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          className="relative size-11"
          aria-label={unread ? `Notificaciones, ${unread} sin leer` : 'Notificaciones'}
        >
          <Bell aria-hidden className="size-5" />
          {unread > 0 && (
            <span
              aria-hidden
              className="absolute top-1 right-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-destructive px-1 text-xs font-semibold text-primary-foreground tabular-nums"
            >
              {unread > 9 ? '9+' : unread}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        aria-label="Notificaciones"
        className="max-h-[70dvh] w-[min(22rem,calc(100vw-2rem))] overflow-y-auto p-0"
      >
        <div className="flex items-center justify-between gap-2 border-b px-4 py-2">
          <h2 className="font-semibold">Notificaciones</h2>
          {unread > 0 && (
            <Button
              variant="link"
              className="h-11 px-0"
              disabled={markAll.isPending}
              onClick={() => markAll.mutate()}
            >
              Marcar como leídas
            </Button>
          )}
        </div>
        {list.isError ? (
          <div className="p-3">
            <ErrorState error={list.error} onRetry={() => void list.refetch()} />
          </div>
        ) : !list.data ? (
          <div className="p-3">
            <ListSkeleton />
          </div>
        ) : !list.data.items.length ? (
          <p className="p-4 text-muted-foreground">
            No tienes avisos. Aquí verás las confirmaciones y recordatorios de tus citas.
          </p>
        ) : (
          <ul className="divide-y">
            {list.data.items.map((n) => (
              <li key={n.id}>
                <button
                  type="button"
                  onClick={() => openItem(n)}
                  className={cn(
                    tall,
                    'h-auto w-full px-4 py-3 text-left outline-none hover:bg-secondary focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-inset',
                    !n.readAt && 'bg-accent',
                  )}
                >
                  <span className="block font-semibold">
                    {n.title}
                    {!n.readAt && (
                      <span className="ml-2 text-sm font-normal text-accent-foreground">Nueva</span>
                    )}
                  </span>
                  <span className="block text-sm">{n.body}</span>
                  <span className="block text-sm text-muted-foreground">
                    {formatShortDate(n.createdAt, timezone)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </PopoverContent>
    </Popover>
  );
}
