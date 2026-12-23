import {
  formatDuration,
  formatPrice,
  formatTime,
  fullName,
  type Appointment,
  type StatsOverview,
} from '@podocare/contracts';
import { Link } from 'react-router';
import { StatusBadge } from '@/components/StatusBadge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { EmptyState } from '../ui/QueryState';

export function TopServices({ services }: { services: StatsOverview['byService'] }) {
  const top = services.slice(0, 6);
  const max = Math.max(1, ...top.map((s) => s.appointments));
  return (
    <section className="rounded-lg border bg-card p-4">
      <h2 className="font-semibold">Servicios más pedidos</h2>
      {top.length === 0 && <EmptyState title="Sin citas en este periodo" />}
      <ol className="mt-3 space-y-3">
        {top.map((s) => (
          <li key={s.serviceId}>
            <div className="flex justify-between gap-3">
              <span className="min-w-0 truncate">{s.name}</span>
              <span className="shrink-0 text-muted-foreground tabular-nums">
                {s.appointments} · {formatPrice(s.revenueCents)}
              </span>
            </div>
            <div className="mt-1 h-1.5 bg-secondary" aria-hidden>
              <div
                className="h-full bg-sage"
                style={{ width: `${(s.appointments / max) * 100}%` }}
              />
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function ProfessionalTable({ rows }: { rows: StatsOverview['byProfessional'] }) {
  return (
    <section className="min-w-0 rounded-lg border bg-card p-4">
      <h2 className="mb-2 font-semibold">Rendimiento por profesional</h2>
      {rows.length === 0 ? (
        <EmptyState title="Sin citas en este periodo" />
      ) : (
        <Table className="tabular-nums">
          <TableHeader>
            <TableRow>
              <TableHead>Profesional</TableHead>
              {['Citas', 'Completadas', 'No asistió', 'Horas', 'Ingresos'].map((h) => (
                <TableHead key={h} className="text-right">
                  {h}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((r) => (
              <TableRow key={r.professionalId}>
                <TableCell>
                  <span
                    className="mr-2 inline-block size-2.5 rounded-sm"
                    style={{ background: r.color }}
                    aria-hidden
                  />
                  <Link
                    className="underline-offset-4 hover:underline"
                    to={`/panel/profesionales/${r.professionalId}`}
                  >
                    {r.name}
                  </Link>
                </TableCell>
                <TableCell className="text-right">{r.appointments}</TableCell>
                <TableCell className="text-right">{r.completed}</TableCell>
                <TableCell className="text-right">{r.noShow}</TableCell>
                <TableCell className="text-right">
                  {formatDuration(r.bookedMinutes) || '0 h'}
                </TableCell>
                <TableCell className="text-right">{formatPrice(r.revenueCents)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </section>
  );
}

export function TodayList({
  items,
  tz,
  onOpen,
}: {
  items: Appointment[];
  tz: string;
  onOpen: (a: Appointment) => void;
}) {
  if (items.length === 0)
    return <EmptyState title="Hoy no hay citas">Puedes crear una desde la agenda.</EmptyState>;
  return (
    <ul className="divide-y">
      {items.map((a) => (
        <li key={a.id}>
          <button
            type="button"
            onClick={() => onOpen(a)}
            className="flex w-full items-center gap-3 px-1 py-2.5 text-left hover:bg-muted/50"
          >
            <span className="w-12 shrink-0 font-semibold tabular-nums">
              {formatTime(a.startsAt, tz)}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">{fullName(a.patient)}</span>
              <span className="block truncate text-muted-foreground">
                {a.service.name} · {fullName(a.professional)}
              </span>
            </span>
            <StatusBadge status={a.status} />
          </button>
        </li>
      ))}
    </ul>
  );
}
