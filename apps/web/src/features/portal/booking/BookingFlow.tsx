import { ApiError } from '@podocare/api-client';
import {
  formatPrice,
  fullName,
  toLocalDate,
  type Professional,
  type PublicClinic,
  type Service,
} from '@podocare/contracts';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ChevronLeft } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';
import { errorMessage, useSession } from '@/lib/session';
import { cn } from '@/lib/utils';
import { DatePicker, TimePicker } from '../SlotPickers';
import { Notice, SubmitButton, tall } from '../ui';
import { ProfessionalStep, ServiceStep } from './ChoiceSteps';
import { DetailsStep } from './DetailsStep';
import { Summary } from './Summary';
import { ANY_PROFESSIONAL, STEPS, useBookingParams } from './useBookingParams';

const HEADINGS = [
  'Elige el servicio',
  '¿Con quién quieres la cita?',
  'Elige el día',
  'Elige la hora',
  'Tus datos',
  'Revisa y confirma',
];

export function BookingFlow({
  clinic,
  services,
  professionals,
}: {
  clinic: PublicClinic;
  services: Service[];
  professionals: Professional[];
}) {
  const { user } = useSession();
  const params = useBookingParams();
  const queryClient = useQueryClient();
  const [slotTaken, setSlotTaken] = useState<string | null>(null);

  const service = services.find((s) => s.id === params.service) ?? null;
  const eligible = service
    ? professionals.filter((p) => service.professionalIds.includes(p.id))
    : [];
  const professional = eligible.find((p) => p.id === params.professional) ?? null;
  const professionalChosen = professional
    ? professional.id
    : params.professional === ANY_PROFESSIONAL
      ? ANY_PROFESSIONAL
      : null;
  const date = professionalChosen ? params.date : null;
  const time =
    date && params.time && toLocalDate(params.time, clinic.timezone) === date ? params.time : null;

  // Nunca se puede saltar un paso sin completar los anteriores.
  const reachable = !service ? 1 : !professionalChosen ? 2 : !date ? 3 : !time ? 4 : !user ? 5 : 6;
  const step = Math.min(params.step ?? Math.min(reachable, 5), reachable);

  const heading = useRef<HTMLHeadingElement>(null);
  const previous = useRef(step);
  useEffect(() => {
    if (previous.current !== step) heading.current?.focus();
    previous.current = step;
  }, [step]);

  const query = {
    serviceId: service?.id ?? '',
    ...(professional && { professionalId: professional.id }),
  };

  const create = useMutation({
    mutationFn: () =>
      api.appointments.create({
        serviceId: service!.id,
        professionalId: professional?.id ?? null,
        startsAt: time!,
      }),
    onSuccess: (appointment) => {
      queryClient.setQueryData(['appointment', appointment.id], appointment);
      void queryClient.invalidateQueries({ queryKey: ['appointments'] });
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
      params.setParams({ confirmada: appointment.id }, { replace: true });
    },
    onError: (error) => {
      if (!(error instanceof ApiError) || error.code !== 'SLOT_TAKEN') return;
      setSlotTaken(error.message);
      void queryClient.invalidateQueries({ queryKey: ['availability'] });
      params.update({ time: null }, true);
    },
  });
  const otherError =
    create.error && !(create.error instanceof ApiError && create.error.code === 'SLOT_TAKEN');
  const goTo = (target: number) => {
    create.reset();
    params.update({ step: String(target) });
  };

  return (
    <div className="max-w-2xl">
      <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">Reservar cita</h1>
      <div className="mt-4 mb-6">
        <p className="text-muted-foreground">
          Paso {step} de {STEPS.length}: {STEPS[step - 1]}
        </p>
        <div aria-hidden className="mt-2 grid grid-cols-6 gap-1">
          {STEPS.map((label, i) => (
            <span
              key={label}
              className={cn('h-1 rounded-sm', i < step ? 'bg-primary' : 'bg-border')}
            />
          ))}
        </div>
      </div>

      {service && step > 1 && (
        <Summary
          clinic={clinic}
          service={service}
          date={date}
          time={time}
          onEdit={goTo}
          professionalName={
            professional ? fullName(professional) : professionalChosen ? 'Primero disponible' : null
          }
        />
      )}

      <section aria-labelledby="step-heading" className="mt-6">
        {step > 1 && (
          <Button variant="ghost" className={cn(tall, '-ml-3 mb-1')} onClick={() => goTo(step - 1)}>
            <ChevronLeft aria-hidden />
            Atrás
          </Button>
        )}
        <h2
          id="step-heading"
          ref={heading}
          tabIndex={-1}
          className="mb-4 text-xl font-semibold outline-none"
        >
          {HEADINGS[step - 1]}
        </h2>

        {step === 4 && slotTaken && (
          <div className="mb-4">
            <Notice tone="warning">
              {slotTaken} Hemos actualizado los huecos: elige otra hora. El resto de tu reserva
              sigue igual.
            </Notice>
          </div>
        )}

        {step === 1 && (
          <ServiceStep
            services={services}
            selected={service?.id ?? null}
            onSelect={(id) =>
              params.update({
                service: id,
                ...(id !== service?.id && { professional: null, date: null, time: null }),
              })
            }
          />
        )}
        {step === 2 && (
          <ProfessionalStep
            professionals={eligible}
            selected={professionalChosen}
            onSelect={(id) =>
              params.update({ professional: id, ...(id !== professionalChosen && { time: null }) })
            }
          />
        )}
        {step === 3 && (
          <DatePicker
            clinic={clinic}
            query={query}
            selected={date}
            onSelect={(d) => params.update({ date: d, ...(d !== date && { time: null }) })}
          />
        )}
        {step === 4 && date && (
          <TimePicker
            clinic={clinic}
            query={query}
            date={date}
            selected={time}
            onSelect={(slot) => {
              setSlotTaken(null);
              create.reset();
              params.update({ time: slot.startsAt });
            }}
          />
        )}
        {step === 5 && <DetailsStep user={user} onContinue={() => goTo(6)} />}
        {step === 6 && service && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              create.mutate();
            }}
          >
            <p className="mb-4">
              Pagarás {formatPrice(service.priceCents)} en la clínica. Puedes cancelar la cita
              online hasta {clinic.cancellationNoticeHours} horas antes.
            </p>
            {service.preparation && (
              <p className="mb-4">
                <strong>Antes de venir:</strong> {service.preparation}
              </p>
            )}
            {otherError && (
              <div className="mb-4">
                <Notice>{errorMessage(create.error)}</Notice>
              </div>
            )}
            <SubmitButton pending={create.isPending} className="w-full sm:w-auto">
              Confirmar cita
            </SubmitButton>
          </form>
        )}
      </section>
    </div>
  );
}
