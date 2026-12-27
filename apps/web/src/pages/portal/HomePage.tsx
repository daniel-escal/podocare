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
import { Beach, Shore } from '@/features/portal/Beach';
import { longDate } from '@/features/portal/dates';
import { useProfessionals, useServices } from '@/features/portal/queries';
import { action, ErrorState, ListSkeleton, tall, textLink, useTitle } from '@/features/portal/ui';
import { useClinic } from '@/lib/session';
import { cn } from '@/lib/utils';

const heading = 'mb-6 text-3xl font-bold tracking-tight md:text-4xl';
const onSea =
  'inline-flex min-h-11 items-center underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-primary-foreground';

function Hours({ clinic }: { clinic: PublicClinic }) {
  const today = toLocalDate(new Date(), clinic.timezone);
  const closures = clinic.closures
    .filter((c) => c.endDate >= today)
    .sort((a, b) => a.startDate.localeCompare(b.startDate))
    .slice(0, 3);
  return (
    <div>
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
        <div className="mt-6 rounded-3xl bg-sand px-6 py-5">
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
      <div className="relative mx-[calc(50%-50vw)] -mt-8 overflow-hidden bg-sand-strong px-[calc(50vw-50%)]">
        <Beach className="absolute inset-y-0 right-0 left-1/2 hidden md:block" />
        <div className="relative pt-10 pb-44 md:max-w-md md:py-24">
          <h1 className="text-5xl leading-[1.02] font-bold tracking-tight text-balance md:text-6xl">
            Cuida tus pies en {c.city}
          </h1>
          <p className="mt-5 max-w-sm text-xl">
            Elige qué necesitas y cuándo quieres venir. Son tres pasos.
          </p>
          <div className="mt-8 flex flex-col items-start gap-3">
            <Button asChild className={cn(tall, action, 'h-16 px-9 text-xl')}>
              <Link to="/reservar">Reservar cita</Link>
            </Button>
            <a href={tel} className={cn(textLink, 'gap-2 text-foreground')}>
              <Phone className="size-5" aria-hidden />o llama al {c.phone}
            </a>
          </div>
        </div>
        <Shore className="absolute inset-x-0 bottom-0 h-36 md:hidden" />
      </div>

      <section aria-labelledby="services" className="pt-12 md:pt-16">
        <h2 id="services" className={heading}>
          ¿Qué necesitas?
        </h2>
        {services.isError ? (
          <ErrorState error={services.error} onRetry={() => void services.refetch()} />
        ) : !services.data ? (
          <ListSkeleton rows={4} />
        ) : !services.data.length ? (
          <p>Llámanos para conocer los servicios disponibles.</p>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {services.data.map((s) => (
              <li key={s.id}>
                <Link
                  to={`/reservar?servicio=${s.id}`}
                  className="flex h-full flex-col rounded-3xl bg-sand p-6 outline-none hover:bg-sand-strong focus-visible:ring-[3px] focus-visible:ring-ring"
                >
                  <span className="text-xl font-bold">{s.name}</span>
                  {s.description && <span className="mt-1 mb-5">{s.description}</span>}
                  <span className="mt-auto flex items-center gap-3 tabular-nums">
                    <span className="text-2xl font-bold">{formatPrice(s.priceCents)}</span>
                    <span>{formatDuration(s.durationMinutes)}</span>
                    <ArrowRight className="ml-auto size-6 text-primary" aria-hidden />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="team" className="pt-16 md:pt-20">
        <h2 id="team" className={heading}>
          Quién te atiende
        </h2>
        {professionals.isError ? (
          <ErrorState error={professionals.error} onRetry={() => void professionals.refetch()} />
        ) : !professionals.data ? (
          <ListSkeleton />
        ) : !professionals.data.length ? (
          <p>Estamos actualizando la información del equipo.</p>
        ) : (
          <ul className="grid gap-x-10 gap-y-8 sm:grid-cols-3">
            {professionals.data.map((p) => (
              <li key={p.id}>
                <h3 className="text-2xl font-bold">
                  {p.firstName} {p.lastName}
                </h3>
                <p className="font-medium text-primary">{p.title}</p>
                {p.bio && <p className="mt-2">{p.bio}</p>}
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="grid gap-12 pt-16 md:grid-cols-[3fr_2fr] md:pt-20">
        <section aria-labelledby="hours">
          <h2 id="hours" className={heading}>
            Horario
          </h2>
          <Hours clinic={c} />
        </section>
        <section
          aria-labelledby="contact"
          className="self-start rounded-3xl bg-primary p-7 text-primary-foreground"
        >
          <h2 id="contact" className="text-3xl font-bold tracking-tight">
            Dónde estamos
          </h2>
          <address className="mt-4 text-xl leading-snug not-italic">
            {c.address}
            <br />
            {c.postalCode} {c.city}
          </address>
          <p className="mt-5 flex flex-col items-start">
            <a href={tel} className={cn(onSea, 'text-2xl font-bold tabular-nums')}>
              {c.phone}
            </a>
            <a href={`mailto:${c.email}`} className={cn(onSea, 'break-all')}>
              {c.email}
            </a>
          </p>
        </section>
      </div>
    </>
  );
}
