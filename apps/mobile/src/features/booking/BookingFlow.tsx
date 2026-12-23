import {
  formatDuration,
  formatPrice,
  formatTime,
  fullName,
  type Appointment,
  type AvailabilitySlot,
} from '@podocare/contracts';
import { useMutation } from '@tanstack/react-query';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import { BackHandler, Platform, type ScrollView, View } from 'react-native';
import { Button } from '@/components/Button';
import { Facts, Group, Row } from '@/components/List';
import { Screen } from '@/components/Screen';
import { Empty, ErrorState, Notice, Query, Skeleton } from '@/components/States';
import { Text } from '@/components/Text';
import { space } from '@/components/theme';
import { api, errorMessage, hasCode } from '@/lib/api';
import { longDate } from '@/lib/dates';
import { successHaptic } from '@/lib/haptics';
import { useClinic, useInvalidateAppointments, useProfessionals, useServices } from '@/lib/queries';
import { Calendar } from './Calendar';
import { DetailsStep } from './DetailsStep';
import { Progress, STEPS } from './Progress';
import { TimeSlots } from './TimeSlots';
import { useAvailability } from './useAvailability';

interface Choice {
  serviceId?: string;
  /** undefined: primero disponible. */
  professionalId?: string;
  date?: string;
  slot?: AvailabilitySlot;
}
const TITLES = [
  '¿Qué necesitas?',
  '¿Con quién?',
  'Elige el día',
  'Elige la hora',
  'Confirma tus datos',
  'Revisa tu cita',
];
const SLOT_TAKEN =
  'Alguien acaba de reservar ese hueco. Elige otra hora: el resto de tu reserva se mantiene.';

interface Props {
  initialServiceId?: string;
  onInitialServiceUsed?: () => void;
  onBooked: (appointment: Appointment) => void;
  safeTop?: boolean;
}

export function BookingFlow({ initialServiceId, onInitialServiceUsed, onBooked, safeTop }: Props) {
  const [step, setStep] = useState(0);
  const [choice, setChoice] = useState<Choice>({});
  const [taken, setTaken] = useState(false);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const clinic = useClinic();
  const services = useServices();
  const professionals = useProfessionals();
  const availability = useAvailability({
    serviceId: choice.serviceId,
    professionalId: choice.professionalId,
  });
  const invalidate = useInvalidateAppointments();

  const service = services.data?.find((s) => s.id === choice.serviceId);
  const professional = professionals.data?.find((p) => p.id === choice.professionalId);
  const professionalName = professional ? fullName(professional) : 'Primero disponible';
  const { timezone } = availability;

  const goTo = useCallback((next: number) => {
    setStep(next);
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, []);

  // Un servicio elegido fuera (desde Inicio) reinicia la reserva en el paso 2.
  const [seenServiceId, setSeenServiceId] = useState<string>();
  if (initialServiceId !== seenServiceId) {
    setSeenServiceId(initialServiceId);
    if (initialServiceId) {
      setChoice({ serviceId: initialServiceId });
      setStep(1);
    }
  }
  useEffect(() => {
    if (initialServiceId) onInitialServiceUsed?.();
  }, [initialServiceId, onInitialServiceUsed]);

  // El botón atrás de Android retrocede un paso antes de salir de la pestaña.
  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== 'android') return;
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        if (step === 0) return false;
        goTo(step - 1);
        return true;
      });
      return () => sub.remove();
    }, [step, goTo]),
  );

  const booking = useMutation({
    mutationFn: () =>
      api.appointments.create({
        serviceId: choice.serviceId ?? '',
        professionalId: choice.professionalId ?? null,
        startsAt: choice.slot?.startsAt ?? '',
      }),
    onSuccess: (appointment) => {
      successHaptic();
      void invalidate();
      setChoice({});
      goTo(0);
      onBooked(appointment);
    },
    onError: (e) => {
      if (!hasCode(e, 'SLOT_TAKEN')) return;
      setTaken(true);
      setChoice((c) => ({ ...c, slot: undefined }));
      goTo(3);
      void invalidate();
    },
  });

  const summary = [
    service &&
      `${service.name} · ${formatDuration(service.durationMinutes)} · ${formatPrice(service.priceCents)}`,
    step > 1 && professionalName,
    step > 2 &&
      choice.date &&
      `${longDate(choice.date)}${choice.slot && step > 3 ? ` a las ${formatTime(choice.slot.startsAt, timezone)}` : ''}`,
    service && clinic.data?.name,
  ]
    .filter(Boolean)
    .join('\n');

  const daySlots = (choice.date && availability.slots.get(choice.date)) || [];
  const calendarBody = () => {
    if (availability.error)
      return <ErrorState error={availability.error} onRetry={() => void availability.refetch()} />;
    if (availability.isPending) return <Skeleton rows={1} height={320} />;
    const first = [...availability.slots.keys()].sort()[0];
    if (!first)
      return (
        <Empty
          title="No hay huecos disponibles"
          message="Prueba con otro profesional o llama a la clínica."
        />
      );
    return (
      <Calendar
        available={(d) => availability.slots.has(d)}
        selected={choice.date}
        initial={first}
        min={availability.today}
        max={availability.lastDate}
        onSelect={(date) => {
          setChoice((c) => ({ ...c, date, slot: c.date === date ? c.slot : undefined }));
          goTo(3);
        }}
      />
    );
  };

  return (
    <Screen
      safeTop={safeTop}
      scrollRef={scroll}
      onRefresh={() => Promise.all([services.refetch(), availability.refetch()])}
      footer={
        step === 5 ? (
          <Button
            label="Confirmar cita"
            busy={booking.isPending}
            onPress={() => booking.mutate()}
          />
        ) : undefined
      }
    >
      <Progress step={step} onBack={() => goTo(step - 1)} summary={summary} />
      <View style={{ gap: space.md }}>
        <Text variant="title" accessibilityLabel={`${TITLES[step]} ${STEPS[step]}`}>
          {TITLES[step]}
        </Text>

        {step === 0 && (
          <Query query={services} rows={4}>
            {(items) => (
              <Group>
                {items.map((s) => (
                  <Row
                    key={s.id}
                    title={s.name}
                    subtitle={`${formatDuration(s.durationMinutes)}. ${s.description}`}
                    value={formatPrice(s.priceCents)}
                    selected={s.id === choice.serviceId}
                    onPress={() => {
                      setChoice((c) => (c.serviceId === s.id ? c : { serviceId: s.id }));
                      goTo(1);
                    }}
                  />
                ))}
              </Group>
            )}
          </Query>
        )}

        {step === 1 && (
          <Query query={professionals}>
            {(items) => {
              const pick = (professionalId?: string) => {
                setChoice((c) =>
                  c.professionalId === professionalId
                    ? c
                    : { serviceId: c.serviceId, professionalId },
                );
                goTo(2);
              };
              return (
                <Group>
                  <Row
                    title="Primero disponible"
                    subtitle="Verás más huecos"
                    selected={!choice.professionalId}
                    onPress={() => pick()}
                  />
                  {items
                    .filter((p) => service?.professionalIds.includes(p.id))
                    .map((p) => (
                      <Row
                        key={p.id}
                        title={fullName(p)}
                        subtitle={p.title}
                        selected={p.id === choice.professionalId}
                        onPress={() => pick(p.id)}
                      />
                    ))}
                </Group>
              );
            }}
          </Query>
        )}

        {step === 2 && (
          <>
            {calendarBody()}
            <Text variant="small" tone="muted">
              Los días resaltados tienen huecos libres.
            </Text>
          </>
        )}

        {step === 3 && (
          <>
            {taken && <Notice tone="warning">{SLOT_TAKEN}</Notice>}
            {availability.isPending ? (
              <Skeleton />
            ) : daySlots.length ? (
              <TimeSlots
                slots={daySlots}
                timezone={timezone}
                selected={choice.slot?.startsAt}
                onSelect={(slot) => {
                  setTaken(false);
                  setChoice((c) => ({ ...c, slot }));
                  goTo(4);
                }}
              />
            ) : (
              <Empty title="No quedan huecos ese día">
                <Button label="Elegir otra fecha" variant="secondary" onPress={() => goTo(2)} />
              </Empty>
            )}
          </>
        )}

        {step === 4 && <DetailsStep onDone={() => goTo(5)} />}

        {step === 5 && service && choice.date && choice.slot && (
          <>
            {booking.error && <Notice tone="danger">{errorMessage(booking.error)}</Notice>}
            <Facts
              items={[
                ['Servicio', service.name],
                [
                  'Fecha',
                  `${longDate(choice.date)} a las ${formatTime(choice.slot.startsAt, timezone)}`,
                ],
                ['Profesional', professionalName],
                ['Duración', formatDuration(service.durationMinutes)],
                ['Precio', `${formatPrice(service.priceCents)}, se paga en la clínica`],
                [
                  'Clínica',
                  clinic.data
                    ? `${clinic.data.name}, ${clinic.data.address}, ${clinic.data.city}`
                    : '',
                ],
              ]}
            />
          </>
        )}
      </View>
    </Screen>
  );
}
