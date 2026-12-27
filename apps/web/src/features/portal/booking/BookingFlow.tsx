import { ApiError } from '@podocare/api-client';
import {
  fullName,
  type AuthResponse,
  type Professional,
  type PublicClinic,
  type RegisterInput,
  type Service,
} from '@podocare/contracts';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ChevronLeft, Phone } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';
import { errorMessage, useSession } from '@/lib/session';
import { cn } from '@/lib/utils';
import { longDate } from '../dates';
import { RegisterForm } from '../RegisterForm';
import { DatePicker, TimePicker } from '../SlotPickers';
import { Notice, SubmitButton, tall, textLink } from '../ui';
import { QuickStep, ServiceStep } from './ChoiceSteps';
import { Summary } from './Summary';
import { useBookingParams } from './useBookingParams';

type View = 'service' | 'quick' | 'day' | 'hour' | 'confirm';
const STEP: Record<View, number> = { service: 1, quick: 2, day: 2, hour: 2, confirm: 3 };

/** Una sola pregunta por pantalla: qué, cuándo y confirmar. */
export function BookingFlow({
  clinic,
  services,
  professionals,
}: {
  clinic: PublicClinic;
  services: Service[];
  professionals: Professional[];
}) {
  const { user, signIn } = useSession();
  const { pathname, search } = useLocation();
  const params = useBookingParams();
  const queryClient = useQueryClient();

  const service = services.find((s) => s.id === params.service) ?? null;
  const eligible = service
    ? professionals.filter((p) => service.professionalIds.includes(p.id))
    : [];
  const professional = eligible.find((p) => p.id === params.professional) ?? null;
  const { date, time } = params;
  const view: View = !service
    ? 'service'
    : time
      ? 'confirm'
      : date
        ? 'hour'
        : params.otherDays
          ? 'day'
          : 'quick';

  const heading = useRef<HTMLHeadingElement>(null);
  const previous = useRef(view);
  useEffect(() => {
    if (previous.current !== view) heading.current?.focus();
    previous.current = view;
  }, [view]);

  const query = {
    serviceId: service?.id ?? '',
    ...(professional && { professionalId: professional.id }),
  };

  const book = useMutation({
    /** Sin sesión, primero crea la cuenta; así basta un botón. */
    mutationFn: async (account: RegisterInput | null) => {
      let auth: AuthResponse | null = null;
      if (account) auth = await api.auth.register(account);
      try {
        const appointment = await api.appointments.create({
          serviceId: service!.id,
          professionalId: professional?.id ?? null,
          startsAt: time!,
        });
        return { auth, appointment, error: null };
      } catch (error) {
        return { auth, appointment: null, error };
      }
    },
    onSuccess: ({ auth, appointment, error }) => {
      // Vacía la caché y vuelve a montar esta pantalla: el resultado se deja en la URL.
      if (auth) signIn(auth);
      if (appointment) {
        queryClient.setQueryData(['appointment', appointment.id], appointment);
        void queryClient.invalidateQueries({ queryKey: ['appointments'] });
        void queryClient.invalidateQueries({ queryKey: ['notifications'] });
        params.setParams({ confirmada: appointment.id }, { replace: true });
        return;
      }
      void queryClient.invalidateQueries({ queryKey: ['availability'] });
      if (error instanceof ApiError && error.code === 'SLOT_TAKEN')
        params.update({ time: null, notice: 'ocupada' }, true);
      else if (auth) params.update({ notice: 'cuenta-creada' }, true);
    },
  });
  const failure = book.error ?? book.data?.error;
  const emailTaken = failure instanceof ApiError && failure.code === 'EMAIL_TAKEN';

  const title = {
    service: '¿Qué necesitas?',
    quick: '¿Cuándo quieres venir?',
    day: 'Elige el día',
    hour: 'Elige la hora',
    confirm: user ? '¿Está todo bien?' : 'Ya casi está',
  }[view];
  const back = {
    service: {},
    quick: { service: null },
    day: { otherDays: null, professional: null },
    hour: { date: null },
    confirm: { time: null },
  }[view];

  return (
    <div className="mx-auto max-w-xl">
      {view !== 'service' && (
        <Button
          variant="ghost"
          className={cn(tall, 'mb-2 -ml-3')}
          onClick={() => {
            book.reset();
            params.update(back);
          }}
        >
          <ChevronLeft aria-hidden />
          Volver
        </Button>
      )}
      <div className="mb-4">
        <p className="mb-2 font-semibold text-muted-foreground">Paso {STEP[view]} de 3</p>
        <div aria-hidden className="flex gap-2">
          {[1, 2, 3].map((n) => (
            <span
              key={n}
              className={cn(
                'h-2 flex-1 rounded-full',
                n <= STEP[view] ? 'bg-primary' : 'bg-border',
              )}
            />
          ))}
        </div>
      </div>
      <h1
        ref={heading}
        tabIndex={-1}
        className="mb-6 text-4xl leading-tight font-bold tracking-tight outline-none md:text-5xl"
      >
        {title}
      </h1>

      {params.notice === 'ocupada' && view !== 'confirm' && (
        <div className="mb-6">
          <Notice tone="warning">
            Esa hora acaba de ocuparla otra persona. Elige otra, por favor.
          </Notice>
        </div>
      )}

      {view === 'service' && (
        <ServiceStep
          services={services}
          onSelect={(id) =>
            params.update({ service: id, professional: null, date: null, time: null })
          }
        />
      )}

      {view === 'quick' && service && (
        <QuickStep
          clinic={clinic}
          serviceId={service.id}
          onSelect={(slot) => params.update({ time: slot.startsAt })}
          onOtherDays={() => params.update({ otherDays: '1' })}
        />
      )}

      {view === 'day' && (
        <>
          {eligible.length > 1 && (
            <div className="mb-6 max-w-md">
              <label htmlFor="professional" className="mb-1.5 block font-medium">
                ¿Con quién?
              </label>
              <select
                id="professional"
                value={professional?.id ?? ''}
                onChange={(e) => params.update({ professional: e.target.value || null }, true)}
                className={cn(
                  tall,
                  'w-full rounded-2xl border border-input bg-card px-4 outline-none focus-visible:ring-[3px] focus-visible:ring-ring',
                )}
              >
                <option value="">Me da igual</option>
                {eligible.map((p) => (
                  <option key={p.id} value={p.id}>
                    {fullName(p)}
                  </option>
                ))}
              </select>
            </div>
          )}
          <DatePicker
            clinic={clinic}
            query={query}
            selected={null}
            onSelect={(d) => params.update({ date: d })}
          />
        </>
      )}

      {view === 'hour' && date && (
        <>
          <p className="mb-4 text-2xl font-semibold">{longDate(date)}</p>
          <TimePicker
            clinic={clinic}
            query={query}
            date={date}
            selected={null}
            onSelect={(slot) => params.update({ time: slot.startsAt })}
          />
        </>
      )}

      {view === 'confirm' && service && time && (
        <>
          <Summary
            clinic={clinic}
            service={service}
            time={time}
            professionalName={professional && fullName(professional)}
          />
          {user ? (
            <form
              className="mt-6 space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                book.mutate(null);
              }}
            >
              {params.notice === 'cuenta-creada' && !failure && (
                <Notice tone="warning">
                  Tu cuenta ya está creada, pero falta guardar la cita. Pulsa «Confirmar cita».
                </Notice>
              )}
              {!!failure && <Notice>{errorMessage(failure)}</Notice>}
              <SubmitButton pending={book.isPending} className="h-14 w-full text-xl">
                Confirmar cita
              </SubmitButton>
            </form>
          ) : (
            <section aria-labelledby="account-heading" className="mt-8">
              <h2 id="account-heading" className="text-2xl font-bold">
                Tus datos
              </h2>
              <p className="mb-4">
                ¿Ya has reservado aquí antes?{' '}
                <Link to="/entrar" state={{ from: pathname + search }} className={textLink}>
                  Entra con tu cuenta
                </Link>
              </p>
              <RegisterForm
                submitLabel="Confirmar cita"
                pending={book.isPending}
                onSubmit={(data) => book.mutate(data)}
              >
                {!!failure && (
                  <Notice>
                    {errorMessage(failure)}
                    {emailTaken && '. Pulsa «Entra con tu cuenta», al principio de tus datos.'}
                  </Notice>
                )}
              </RegisterForm>
            </section>
          )}
        </>
      )}

      <p className="mt-10 border-t pt-6">
        ¿Prefieres pedirla por teléfono?{' '}
        <a href={`tel:${clinic.phone.replace(/\s/g, '')}`} className={cn(textLink, 'gap-2')}>
          <Phone className="size-5" aria-hidden />
          {clinic.phone}
        </a>
      </p>
    </div>
  );
}
