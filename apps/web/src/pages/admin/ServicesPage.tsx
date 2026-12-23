import { formatDuration, formatPrice, type Service } from '@podocare/contracts';
import { useMutation } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useInvalidate, useServices } from '@/features/admin/lib/queries';
import { ServiceDialog } from '@/features/admin/services/ServiceDialog';
import { PageHeader } from '@/features/admin/ui/PageHeader';
import { EmptyState, QueryState } from '@/features/admin/ui/QueryState';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/session';

export default function ServicesPage() {
  const query = useServices();
  const invalidate = useInvalidate();
  const [editing, setEditing] = useState<Service | 'new' | null>(null);
  const toggle = useMutation({
    mutationFn: (s: Service) => api.services.update(s.id, { isActive: !s.isActive }),
    onSuccess: async (s) => {
      toast.success(s.isActive ? 'Servicio activado' : 'Servicio desactivado');
      await invalidate('services', 'availability');
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  return (
    <>
      <PageHeader
        title="Servicios"
        description="Los inactivos no se pueden reservar."
        actions={
          <Button className="h-11 md:h-9" onClick={() => setEditing('new')}>
            <Plus aria-hidden />
            Nuevo servicio
          </Button>
        }
      />
      <QueryState query={query}>
        {(data) =>
          data.length === 0 ? (
            <EmptyState title="Todavía no hay servicios">
              Crea el primero para poder reservar citas.
            </EmptyState>
          ) : (
            <div className="rounded-lg border bg-card">
              <Table className="tabular-nums">
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-4">Servicio</TableHead>
                    <TableHead className="hidden sm:table-cell">Duración</TableHead>
                    <TableHead className="hidden md:table-cell">Margen</TableHead>
                    <TableHead className="text-right">Precio</TableHead>
                    <TableHead className="hidden text-right md:table-cell">Profesionales</TableHead>
                    <TableHead className="pr-4 text-right">Activo</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.map((s) => (
                    <TableRow key={s.id}>
                      <TableCell className="py-2 pl-4 whitespace-normal">
                        <button
                          type="button"
                          className="min-h-9 text-left font-medium underline underline-offset-4"
                          onClick={() => setEditing(s)}
                        >
                          {s.name}
                        </button>
                        <span className="block text-muted-foreground sm:hidden">
                          {formatDuration(s.durationMinutes)}
                        </span>
                      </TableCell>
                      <TableCell className="hidden sm:table-cell">
                        {formatDuration(s.durationMinutes)}
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        {formatDuration(s.bufferMinutes) || '—'}
                      </TableCell>
                      <TableCell className="text-right">{formatPrice(s.priceCents)}</TableCell>
                      <TableCell className="hidden text-right md:table-cell">
                        {s.professionalIds.length}
                      </TableCell>
                      <TableCell className="pr-4 text-right">
                        <Switch
                          checked={s.isActive}
                          disabled={toggle.isPending}
                          aria-label={`${s.name} activo`}
                          onCheckedChange={() => toggle.mutate(s)}
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )
        }
      </QueryState>
      {editing && (
        <ServiceDialog
          service={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}
