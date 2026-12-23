import type { DatesSetArg, EventDropArg } from '@fullcalendar/core';
import type { DateClickArg } from '@fullcalendar/interaction';
import {
  APPOINTMENT_STATUSES,
  APPOINTMENT_STATUS_LABEL,
  formatLongDate,
  formatTime,
  fullName,
  type Appointment,
  type PublicClinic,
} from '@podocare/contracts';
import { useMutation } from '@tanstack/react-query';
import { Ban, Plus } from 'lucide-react';
import { useCallback, useState } from 'react';
import { useSearchParams } from 'react-router';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { AppointmentSheet } from '@/features/admin/calendar/AppointmentSheet';
import { BlockDialog } from '@/features/admin/calendar/BlockDialog';
import { BlockList } from '@/features/admin/calendar/BlockList';
import { CalendarView, VIEWS } from '@/features/admin/calendar/CalendarView';
import {
  NewAppointmentDialog,
  type NewAppointmentDefaults,
} from '@/features/admin/calendar/NewAppointmentDialog';
import {
  useCalendarData,
  type Range,
  type StatusFilter,
} from '@/features/admin/calendar/useCalendarData';
import { useInvalidateAppointments, useProfessionals } from '@/features/admin/lib/queries';
import { fromWall } from '@/features/admin/lib/time';
import { ConfirmDialog } from '@/features/admin/ui/ConfirmDialog';
import { Field } from '@/features/admin/ui/Field';
import { NativeSelect } from '@/features/admin/ui/NativeSelect';
import { PageHeader } from '@/features/admin/ui/PageHeader';
import { ErrorState, QueryState } from '@/features/admin/ui/QueryState';
import { api } from '@/lib/api';
import { errorMessage, useClinic, useUser } from '@/lib/session';

export default function CalendarPage() {
  const clinic = useClinic();
  return <QueryState query={clinic}>{(c) => <Agenda clinic={c} />}</QueryState>;
}

interface Move {
  appointment: Appointment;
  startsAt: string;
  revert: () => void;
}

function Agenda({ clinic }: { clinic: PublicClinic }) {
  const tz = clinic.timezone;
  const user = useUser();
  const desk = user.role !== 'PODIATRIST';
  const canBlock = desk || user.canManageAvailability;
  const [params, setParams] = useSearchParams();
  const professionalId = desk ? (params.get('profesional') ?? '') : '';
  const status: StatusFilter =
    (['all', ...APPOINTMENT_STATUSES] as const).find((s) => s === params.get('estado')) ?? '';
  const [initial] = useState(() => ({
    view:
      VIEWS.find((v) => v === params.get('vista')) ??
      (window.matchMedia?.('(max-width: 767px)').matches ? 'timeGridDay' : 'timeGridWeek'),
    date: params.get('fecha') ?? undefined,
  }));
  const [range, setRange] = useState<Range | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [creating, setCreating] = useState<NewAppointmentDefaults | null>(null);
  const [blocking, setBlocking] = useState(false);
  const [move, setMove] = useState<Move | null>(null);

  const professionals = useProfessionals();
  const nameOf = useCallback(
    (id: string) => {
      const found = professionals.data?.find((p) => p.id === id);
      return found ? fullName(found) : '';
    },
    [professionals.data],
  );
  const data = useCalendarData({ clinic, range, professionalId, status, nameOf });
  const invalidate = useInvalidateAppointments();
  const reschedule = useMutation({
    mutationFn: (m: Move) =>
      api.appointments.reschedule(m.appointment.id, { startsAt: m.startsAt }),
    onSuccess: () => toast.success('Cita cambiada'),
    onError: (e, m) => {
      m.revert();
      toast.error(errorMessage(e));
    },
    onSettled: async () => {
      setMove(null);
      await invalidate();
    },
  });

  const setParam = useCallback(
    (changes: Record<string, string>) =>
      setParams(
        (current) => {
          const next = new URLSearchParams(current);
          for (const [key, value] of Object.entries(changes)) {
            if (value) next.set(key, value);
            else next.delete(key);
          }
          return next;
        },
        { replace: true },
      ),
    [setParams],
  );
  const onDates = (arg: DatesSetArg) => {
    setRange({ from: fromWall(arg.start, tz), to: fromWall(arg.end, tz) });
    const view = { vista: arg.view.type, fecha: arg.view.currentStart.toISOString().slice(0, 10) };
    // FullCalendar avisa durante el primer montaje, antes de que se pueda navegar.
    queueMicrotask(() => setParam(view));
  };
  const onDateClick = (arg: DateClickArg) =>
    setCreating({
      date: arg.dateStr.slice(0, 10),
      professionalId,
      ...(!arg.allDay && { startsAt: fromWall(arg.date, tz) }),
    });
  const onDrop = (arg: EventDropArg) => {
    const appointment = arg.event.extendedProps.appointment as Appointment | undefined;
    if (!appointment || !arg.event.start) return arg.revert();
    setMove({ appointment, startsAt: fromWall(arg.event.start, tz), revert: arg.revert });
  };
  const failed = data.appointments.isError
    ? data.appointments
    : data.blocks.isError
      ? data.blocks
      : null;
  const day =
    params.get('vista') === 'timeGridDay' ? (params.get('fecha') ?? undefined) : undefined;
  const ownProfessionals = (professionals.data ?? []).filter((p) =>
    desk ? p.isActive : p.id === user.professionalId,
  );

  return (
    <>
      <PageHeader
        title={desk ? 'Agenda' : 'Mi agenda'}
        actions={
          <>
            {canBlock && (
              <Button variant="outline" className="h-11 md:h-9" onClick={() => setBlocking(true)}>
                <Ban aria-hidden />
                Bloquear horario
              </Button>
            )}
            {desk && (
              <Button
                className="h-11 md:h-9"
                onClick={() => setCreating({ professionalId, date: day })}
              >
                <Plus aria-hidden />
                Nueva cita
              </Button>
            )}
          </>
        }
      />
      <div className="mb-3 flex flex-wrap items-end gap-3">
        {desk && (
          <Field label="Profesional" className="w-full sm:w-60">
            {(f) => (
              <NativeSelect
                {...f}
                value={professionalId}
                onChange={(e) => setParam({ profesional: e.target.value })}
              >
                <option value="">Todo el equipo</option>
                {(professionals.data ?? []).map((p) => (
                  <option key={p.id} value={p.id}>
                    {fullName(p)}
                  </option>
                ))}
              </NativeSelect>
            )}
          </Field>
        )}
        <Field label="Estado" className="w-full sm:w-52">
          {(f) => (
            <NativeSelect
              {...f}
              value={status}
              onChange={(e) => setParam({ estado: e.target.value })}
            >
              <option value="">Sin las canceladas</option>
              <option value="all">Todas</option>
              {APPOINTMENT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {APPOINTMENT_STATUS_LABEL[s]}
                </option>
              ))}
            </NativeSelect>
          )}
        </Field>
        {desk && !professionalId && (
          <ul
            aria-label="Colores por profesional"
            className="flex flex-wrap gap-x-4 gap-y-1 pb-2 text-muted-foreground"
          >
            {ownProfessionals.map((p) => (
              <li key={p.id} className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-sm" style={{ background: p.color }} aria-hidden />
                {fullName(p)}
              </li>
            ))}
          </ul>
        )}
      </div>
      {failed && <ErrorState error={failed.error} onRetry={() => void failed.refetch()} />}
      <p role="status" className="mb-2 min-h-5 text-xs text-muted-foreground">
        {data.appointments.isFetching
          ? 'Cargando citas…'
          : data.visible.length === 0
            ? 'No hay citas en estas fechas con estos filtros.'
            : `${data.visible.length} citas en estas fechas.`}
        {(data.appointments.data?.total ?? 0) > 500 &&
          ' Solo se muestran las 500 primeras: acorta la vista o filtra.'}
      </p>
      <CalendarView
        tz={tz}
        events={data.events}
        initialView={initial.view}
        initialDate={initial.date}
        slotMin={data.slotMin}
        slotMax={data.slotMax}
        editable={desk}
        onDates={onDates}
        onDateClick={desk ? onDateClick : undefined}
        onOpen={setOpenId}
        onDrop={onDrop}
      />
      {!!data.blocks.data?.length && (
        <section className="mt-5">
          <h2 className="font-semibold">Bloqueos en estas fechas</h2>
          <BlockList items={data.blocks.data} tz={tz} nameOf={nameOf} canRemove={canBlock} />
        </section>
      )}
      <AppointmentSheet appointmentId={openId} tz={tz} onClose={() => setOpenId(null)} />
      {creating && (
        <NewAppointmentDialog defaults={creating} tz={tz} onClose={() => setCreating(null)} />
      )}
      {blocking && (
        <BlockDialog
          tz={tz}
          professionals={ownProfessionals}
          professionalId={professionalId || (desk ? undefined : (user.professionalId ?? undefined))}
          date={day}
          onClose={() => setBlocking(false)}
        />
      )}
      <ConfirmDialog
        open={!!move}
        title="Cambiar la cita"
        description={
          move
            ? `${fullName(move.appointment.patient)}: de ${formatLongDate(move.appointment.startsAt, tz)} a las ${formatTime(move.appointment.startsAt, tz)} a ${formatLongDate(move.startsAt, tz)} a las ${formatTime(move.startsAt, tz)}.`
            : ''
        }
        confirmLabel="Cambiar cita"
        pending={reschedule.isPending}
        onCancel={() => {
          move?.revert();
          setMove(null);
        }}
        onConfirm={() => move && reschedule.mutate(move)}
      />
    </>
  );
}
