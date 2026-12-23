import type { AppNotification } from '@podocare/contracts';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Bell } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { api } from '@/lib/api';
import { errorMessage, useClinic } from '@/lib/session';
import { cn } from '@/lib/utils';
import { keys, useInvalidate } from '../lib/queries';
import { formatDateTime } from '../lib/time';
import { EmptyState, QueryState } from '../ui/QueryState';

export function NotificationCenter() {
  const invalidate = useInvalidate();
  const tz = useClinic().data?.timezone ?? 'UTC';
  const query = useQuery({
    queryKey: keys.notifications,
    queryFn: api.notifications.list,
    refetchInterval: 60_000,
  });
  const mark = useMutation({
    mutationFn: (id: string | null) =>
      id ? api.notifications.markRead(id) : api.notifications.markAllRead(),
    onSuccess: () => invalidate('notifications'),
    onError: (e) => toast.error(errorMessage(e)),
  });
  const unread = query.data?.unread ?? 0;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative size-11 md:size-9"
          aria-label={unread ? `Avisos, ${unread} sin leer` : 'Avisos'}
        >
          <Bell aria-hidden />
          {unread > 0 && (
            <span
              className="absolute top-1 right-1 min-w-4 rounded-full bg-primary px-1 text-[10px] leading-4 font-semibold text-primary-foreground tabular-nums"
              aria-hidden
            >
              {unread > 9 ? '9+' : unread}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[min(22rem,calc(100vw-1rem))] p-0">
        <div className="flex items-center justify-between gap-2 border-b px-3 py-2">
          <h2 className="text-sm font-semibold">Avisos</h2>
          {unread > 0 && (
            <Button
              variant="link"
              size="sm"
              disabled={mark.isPending}
              onClick={() => mark.mutate(null)}
            >
              Marcar todo como leído
            </Button>
          )}
        </div>
        <div className="max-h-96 overflow-y-auto">
          <div className="px-3">
            <QueryState query={query}>
              {(data) =>
                data.items.length === 0 ? (
                  <EmptyState title="No tienes avisos">
                    Aquí verás los cambios de citas que te afecten.
                  </EmptyState>
                ) : (
                  <ul className="-mx-3 divide-y">
                    {data.items.map((n) => (
                      <Item key={n.id} item={n} tz={tz} onRead={() => mark.mutate(n.id)} />
                    ))}
                  </ul>
                )
              }
            </QueryState>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}

function Item({ item, tz, onRead }: { item: AppNotification; tz: string; onRead: () => void }) {
  const unread = !item.readAt;
  return (
    <li className={cn('px-3 py-2.5 text-sm', unread && 'bg-info-soft/50')}>
      <p className={cn(unread && 'font-semibold')}>
        {item.title}
        {unread && <span className="sr-only"> (sin leer)</span>}
      </p>
      <p className="text-muted-foreground">{item.body}</p>
      <div className="mt-1 flex items-center justify-between gap-2 text-xs text-muted-foreground">
        <span className="tabular-nums">{formatDateTime(item.createdAt, tz)}</span>
        {unread && (
          <Button variant="link" size="xs" onClick={onRead}>
            Marcar como leído
          </Button>
        )}
      </div>
    </li>
  );
}
