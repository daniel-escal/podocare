import {
  fullName,
  type ProfessionalDetail,
  type TimeRange,
  type UpdateProfessionalInput,
} from '@podocare/contracts';
import { useMutation, useQuery } from '@tanstack/react-query';
import { ArrowLeft, CalendarDays } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { WeeklyHoursEditor } from '@/features/admin/hours/WeeklyHoursEditor';
import { keys, useInvalidate, useServices } from '@/features/admin/lib/queries';
import { UpcomingBlocks } from '@/features/admin/professionals/Blocks';
import { ProfessionalDialog } from '@/features/admin/professionals/ProfessionalDialog';
import { CheckList } from '@/features/admin/ui/CheckList';
import { PageHeader } from '@/features/admin/ui/PageHeader';
import { QueryState } from '@/features/admin/ui/QueryState';
import { SwitchRow } from '@/features/admin/ui/SwitchRow';
import { api } from '@/lib/api';
import { errorMessage, useClinic } from '@/lib/session';

export default function ProfessionalPage() {
  const { id = '' } = useParams();
  const query = useQuery({
    queryKey: [...keys.professionals, 'one', id],
    queryFn: () => api.professionals.get(id),
  });
  return (
    <>
      <Link
        to="/panel/profesionales"
        className="mb-2 inline-flex min-h-9 items-center gap-1 text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Profesionales
      </Link>
      <QueryState query={query}>{(p) => <Professional key={p.id} professional={p} />}</QueryState>
    </>
  );
}

function Professional({ professional: p }: { professional: ProfessionalDetail }) {
  const tz = useClinic().data?.timezone;
  const invalidate = useInvalidate();
  const services = useServices();
  const [editing, setEditing] = useState(false);
  const [serviceIds, setServiceIds] = useState(p.serviceIds);
  const update = useMutation({
    mutationFn: ({ input }: { input: UpdateProfessionalInput; done: string }) =>
      api.professionals.update(p.id, input),
    onSuccess: async (_, { done }) => {
      toast.success(done);
      await invalidate('professionals', 'services', 'availability');
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const hours = useMutation({
    mutationFn: (ranges: TimeRange[]) => api.professionals.setWorkingHours(p.id, ranges),
    onSuccess: async () => {
      toast.success('Horario guardado');
      await invalidate('professionals', 'availability');
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const dirty = [...serviceIds].sort().join() !== [...p.serviceIds].sort().join();

  return (
    <>
      <PageHeader
        title={fullName(p)}
        description={[
          p.title,
          p.licenseNumber && `Col. ${p.licenseNumber}`,
          p.userId ? 'con cuenta de acceso' : 'sin cuenta de acceso',
        ]
          .filter(Boolean)
          .join(' · ')}
        actions={
          <>
            <Button asChild variant="outline" className="h-11 md:h-9">
              <Link to={`/panel/agenda?profesional=${p.id}`}>
                <CalendarDays aria-hidden />
                Ver su agenda
              </Link>
            </Button>
            <Button className="h-11 md:h-9" onClick={() => setEditing(true)}>
              Editar datos
            </Button>
          </>
        }
      />
      <div className="grid items-start gap-8 xl:grid-cols-2">
        <div className="space-y-8">
          <section className="divide-y border-y">
            <SwitchRow
              label="Activo"
              hint="Si lo desactivas, no se le podrán reservar citas."
              checked={p.isActive}
              disabled={update.isPending}
              onChange={(isActive) =>
                update.mutate({
                  input: { isActive },
                  done: isActive ? 'Profesional activado' : 'Profesional desactivado',
                })
              }
            />
            <SwitchRow
              label="Gestiona su disponibilidad"
              hint="Puede bloquear su propio horario."
              checked={p.canManageAvailability}
              disabled={update.isPending}
              onChange={(canManageAvailability) =>
                update.mutate({ input: { canManageAvailability }, done: 'Permiso guardado' })
              }
            />
          </section>
          <section>
            <CheckList
              legend="Servicios que presta"
              empty="Todavía no hay servicios."
              options={(services.data ?? []).map((s) => ({ id: s.id, label: s.name }))}
              value={serviceIds}
              onChange={setServiceIds}
            />
            <Button
              variant="outline"
              className="mt-2 h-11 md:h-9"
              disabled={!dirty || update.isPending}
              onClick={() => update.mutate({ input: { serviceIds }, done: 'Servicios guardados' })}
            >
              Guardar servicios
            </Button>
          </section>
          {tz && <UpcomingBlocks professional={p} tz={tz} />}
        </div>
        <section>
          <h2 className="mb-2 font-semibold">Horario semanal</h2>
          <WeeklyHoursEditor
            initial={p.workingHours}
            saving={hours.isPending}
            onSave={(ranges) => hours.mutate(ranges)}
          />
        </section>
      </div>
      {editing && <ProfessionalDialog professional={p} onClose={() => setEditing(false)} />}
    </>
  );
}
