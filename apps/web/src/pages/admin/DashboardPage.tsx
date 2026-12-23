import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { DailyChart, MonthlyChart } from '@/features/admin/dashboard/Charts';
import { Filters } from '@/features/admin/dashboard/Filters';
import { KpiStrip } from '@/features/admin/dashboard/KpiStrip';
import { rangeError, readRange } from '@/features/admin/dashboard/range';
import { ProfessionalTable, TodayList, TopServices } from '@/features/admin/dashboard/Tables';
import { AppointmentSheet } from '@/features/admin/calendar/AppointmentSheet';
import { keys, useProfessionals } from '@/features/admin/lib/queries';
import { formatDay, localRange, today } from '@/features/admin/lib/time';
import { PageHeader } from '@/features/admin/ui/PageHeader';
import { QueryState, Rows } from '@/features/admin/ui/QueryState';
import { api } from '@/lib/api';
import { useClinic } from '@/lib/session';

export default function DashboardPage() {
  const clinic = useClinic();
  return <QueryState query={clinic}>{(c) => <Dashboard tz={c.timezone} />}</QueryState>;
}

function Dashboard({ tz }: { tz: string }) {
  const [params, setParams] = useSearchParams();
  const [openId, setOpenId] = useState<string | null>(null);
  const day = today(tz);
  const { preset, from, to } = readRange(params, day);
  const professionalId = params.get('profesional') ?? '';
  const invalid = rangeError(from, to);
  const professionals = useProfessionals();
  const stats = useQuery({
    queryKey: [...keys.stats, from, to, professionalId],
    queryFn: () => api.stats.overview({ from, to, ...(professionalId && { professionalId }) }),
    enabled: !invalid,
    placeholderData: keepPreviousData,
  });
  const todays = useQuery({
    queryKey: [...keys.appointments, 'today', day, professionalId],
    queryFn: () =>
      api.appointments.list({
        ...localRange(day, day, tz),
        ...(professionalId && { professionalId }),
        pageSize: 500,
      }),
  });
  const change = (changes: Record<string, string>) =>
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
    );

  return (
    <>
      <PageHeader
        title="Resumen"
        description={invalid ? undefined : `Del ${formatDay(from)} al ${formatDay(to)}`}
        actions={
          <Button asChild className="h-11 md:h-9">
            <Link to="/panel/agenda">Abrir la agenda</Link>
          </Button>
        }
      />
      <Filters
        preset={preset}
        from={from}
        to={to}
        professionalId={professionalId}
        professionals={professionals.data ?? []}
        onChange={change}
      />
      {invalid ? (
        <p role="alert" className="text-destructive">
          {invalid}
        </p>
      ) : (
        <QueryState
          query={stats}
          skeleton={
            <div className="space-y-4" role="status" aria-label="Cargando">
              <Skeleton className="h-24" />
              <Skeleton className="h-72" />
            </div>
          }
        >
          {(s) => (
            <div className="space-y-4">
              <KpiStrip stats={s} />
              <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                <DailyChart daily={s.daily} />
                <MonthlyChart monthly={s.monthly} />
              </div>
              <ProfessionalTable rows={s.byProfessional} />
            </div>
          )}
        </QueryState>
      )}
      <div className="mt-4 grid grid-cols-1 items-start gap-4 xl:grid-cols-2">
        <section className="rounded-lg border bg-card p-4">
          <h2 className="mb-1 font-semibold">Citas de hoy</h2>
          <QueryState query={todays} skeleton={<Rows count={4} />}>
            {(data) => (
              <TodayList
                items={data.items.filter((a) => a.status !== 'CANCELLED')}
                tz={tz}
                onOpen={(a) => setOpenId(a.id)}
              />
            )}
          </QueryState>
        </section>
        {stats.data && !invalid && <TopServices services={stats.data.byService} />}
      </div>
      <AppointmentSheet appointmentId={openId} tz={tz} onClose={() => setOpenId(null)} />
    </>
  );
}
