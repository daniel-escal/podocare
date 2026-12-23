import type { AvailabilityException } from '@podocare/contracts';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/session';
import { useInvalidate } from '../lib/queries';
import { formatDateTime } from '../lib/time';
import { ConfirmDialog } from '../ui/ConfirmDialog';

export const KIND_LABEL = { BLOCK: 'Bloqueo', VACATION: 'Vacaciones' } as const;

export function BlockList({
  items,
  tz,
  nameOf,
  canRemove,
}: {
  items: AvailabilityException[];
  tz: string;
  nameOf?: (professionalId: string) => string;
  canRemove: boolean;
}) {
  const [removing, setRemoving] = useState<AvailabilityException | null>(null);
  const invalidate = useInvalidate();
  const mutation = useMutation({
    mutationFn: (id: string) => api.professionals.removeException(id),
    onSuccess: async () => {
      toast.success('Bloqueo quitado');
      setRemoving(null);
      await invalidate('exceptions', 'availability');
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const period = (e: AvailabilityException) =>
    `${formatDateTime(e.startsAt, tz)} – ${formatDateTime(e.endsAt, tz)}`;

  return (
    <>
      <ul className="divide-y">
        {items.map((e) => (
          <li key={e.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
            <div className="min-w-0">
              <p className="font-medium">
                {KIND_LABEL[e.kind]}
                {nameOf && ` · ${nameOf(e.professionalId)}`}
              </p>
              <p className="text-muted-foreground tabular-nums">
                {period(e)}
                {e.reason && ` · ${e.reason}`}
              </p>
            </div>
            {canRemove && (
              <Button
                variant="outline"
                size="sm"
                className="h-11 md:h-8"
                onClick={() => setRemoving(e)}
              >
                Quitar bloqueo
              </Button>
            )}
          </li>
        ))}
      </ul>
      <ConfirmDialog
        open={!!removing}
        title="Quitar bloqueo"
        description={removing ? `Se podrá volver a reservar del ${period(removing)}.` : ''}
        confirmLabel="Quitar bloqueo"
        pending={mutation.isPending}
        onCancel={() => setRemoving(null)}
        onConfirm={() => removing && mutation.mutate(removing.id)}
      />
    </>
  );
}
