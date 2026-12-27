import {
  formatDuration,
  formatPrice,
  minuteToTime,
  toLocalDate,
  WEEKDAY_LABEL,
  type PublicClinic,
} from '@podocare/contracts';
import { ArrowRight, Phone } from 'lucide-react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import { longDate } from '@/features/portal/dates';
import { useProfessionals, useServices } from '@/features/portal/queries';
import { ErrorState, ListSkeleton, tall, useTitle } from '@/features/portal/ui';
import { useClinic } from '@/lib/session';
import { cn } from '@/lib/utils';

const section = 'grid gap-x-12 gap-y-6 border-t py-12 md:grid-cols-[14rem_1fr] md:py-16';
const heading = 'text-2xl font-semibold tracking-tight';

function Hours({ clinic }: { clinic: PublicClinic }) {
  const today = toLocalDate(new Date(), clinic.timezone);
  const closures = clinic.closures
    .filter((c) => c.endDate >= today)
    .sort((a, b) => a.startDate.localeCompare(b.startDate))
    .slice(0, 3);
  return (
    <div className="max-w-xl">
      <dl className="divide-y tabular-nums">
        {[1, 2, 3, 4, 5, 6, 7].map((day) => {
          const ranges = clinic.openingHours
            .filter((r) => r.weekday === day)
            .sort((a, b) => a.startMinute - b.startMinute);
          return (
            <div key={day} className="flex justify-between gap-4 py-2">
              <dt className="font-medium">{WEEKDAY_LABEL[day]}</dt>
              <dd className={cn('text-right', !ranges.length && 'text-muted-foreground')}>
                {ranges.length
                  ? ranges.map((r) => (
                      <span key={r.startMinute} className="block sm:ml-5 sm:inline-block">
                        {minuteToTime(r.startMinute)}–{minuteToTime(r.endMinute)}
                      </span>
                    ))
                  : 'Cerrado'}
              </dd>
            </div>
          );
        })}
      </dl>
      {closures.length > 0 && (
        <div className="mt-6 rounded-md bg-warning-soft px-4 py-3 text-warning">
          <h3 className="font-semibold">Próximos cierres</h3>
          <ul>
            {closures.map((c) => (
              <li key={c.id}>
                {longDate(c.startDate)}
                {c.endDate !== c.startDate && ` a ${longDate(c.endDate).toLowerCase()}`}: {c.reason}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export default function HomePage() {
  useTitle('Clínica de podología');
  const clinic = useClinic();
  const services = useServices();
  const professionals = useProfessionals();
  if (clinic.isError)
    return (
      <div className="py-8">
        <ErrorState error={clinic.error} onRetry={() => void clinic.refetch()} />
      </div>
    );
  if (!clinic.data)
    return (
      <div className="py-8">
        <ListSkeleton rows={5} />
      </div>
    );
  const c = clinic.data;
  const tel = `tel:${c.phone.replace(/\s/g, '')}`;

  return (
    <>
      <div className="mx-[calc(50%-50vw)] -mt-8 bg-primary px-[calc(50vw-50%)] text-primary-foreground">
        <div className="py-12 md:py-20">
          <p className="text-lg">{c.name}</p>
          <h1 className="mt-3 max-w-3xl text-5xl leading-[1.05] font-semibold tracking-tight text-balance md:text-7xl">
            Podología en {c.city}
          </h1>
          <p className="mt-5 max-w-md text-lg">
            Pide cita online: di qué necesitas y cuándo quieres venir.
          </p>
          <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-8">
            <Button
              asChild
              className={cn(tall, 'h-12 bg-card px-8 font-semibold text-primary hover:bg-accent')}
            >
              <Link to="/reservar">Reservar cita</Link>
            </Button>
            <a
              href={tel}
              className="inline-flex min-h-11 items-center gap-2 underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-primary-foreground"
            >
              <Phone className="size-4" aria-hidden />
              {c.phone}
            </a>
          </div>
          <p className="mt-6">
            {c.address}, {c.postalCode} {c.city}
          </p>
        </div>
      </div>

      <section aria-labelledby="services" className={cn(section, 'border-t-0')}>
        <div>
          <h2 id="services" className={heading}>
            Servicios
          </h2>
          <p className="mt-2 text-muted-foreground">Toca un servicio para reservarlo.</p>
        </div>
        {services.isError ? (
          <ErrorState error={services.error} onRetry={() => void services.refetch()} />
        ) : !services.data ? (
          <ListSkeleton rows={4} />
        ) : !services.data.length ? (
          <p>Llámanos para conocer los servicios disponibles.</p>
        ) : (
          <ul className="divide-y border-y">
            {services.data.map((s) => (
              <li key={s.id}>
                <Link
                  to={`/reservar?servicio=${s.id}`}
                  className="group flex items-baseline gap-4 py-5 outline-none hover:bg-card focus-visible:ring-[3px] focus-visible:ring-ring"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block text-xl font-semibold group-hover:underline">
                      {s.name}
                    </span>
                    {s.description && (
                      <span className="mt-1 block max-w-prose text-muted-foreground">
                        {s.description}
                      </span>
                    )}
                    <span className="mt-1 block text-muted-foreground tabular-nums">
                      {formatDuration(s.durationMinutes)}
                    </span>
                  </span>
                  <span className="text-xl font-semibold whitespace-nowrap tabular-nums">
                    {formatPrice(s.priceCents)}
                  </span>
                  <ArrowRight className="size-5 shrink-0 self-center text-primary" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="team" className={section}>
        <h2 id="team" className={heading}>
          Equipo
        </h2>
        {professionals.isError ? (
          <ErrorState error={professionals.error} onRetry={() => void professionals.refetch()} />
        ) : !professionals.data ? (
          <ListSkeleton />
        ) : !professionals.data.length ? (
          <p>Estamos actualizando la información del equipo.</p>
        ) : (
          <ul className="grid gap-x-8 gap-y-8 sm:grid-cols-3">
            {professionals.data.map((p) => (
              <li key={p.id} className="border-l-4 pl-4" style={{ borderColor: p.color }}>
                <h3 className="text-lg font-semibold">
                  {p.firstName} {p.lastName}
                </h3>
                <p>{p.title}</p>
                {p.bio && <p className="mt-2 text-muted-foreground">{p.bio}</p>}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="hours" className={section}>
        <h2 id="hours" className={heading}>
          Horario
        </h2>
        <Hours clinic={c} />
      </section>

      <section aria-labelledby="contact" className={section}>
        <h2 id="contact" className={heading}>
          Dónde estamos
        </h2>
        <div>
          <address className="text-2xl leading-snug not-italic">
            {c.address}
            <br />
            {c.postalCode} {c.city}
          </address>
          <p className="mt-4 flex flex-col items-start">
            <a
              href={tel}
              className="inline-flex min-h-11 items-center text-xl font-semibold text-primary underline underline-offset-4 tabular-nums"
            >
              {c.phone}
            </a>
            <a
              href={`mailto:${c.email}`}
              className="inline-flex min-h-11 items-center break-all text-primary underline underline-offset-4"
            >
              {c.email}
            </a>
          </p>
        </div>
      </section>
    </>
  );
}
