import {
  formatPrice,
  fullName,
  spokenTime,
  suggestSlots,
  toLocalDate,
  type Appointment,
  type AuthResponse,
  type RegisterInput,
} from '@podocare/contracts';
import { useMutation } from '@tanstack/react-query';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import { BackHandler, Platform, type ScrollView, View } from 'react-native';
import { Button } from '@/components/Button';
import { Group, Row } from '@/components/List';
import { Screen } from '@/components/Screen';
import { Empty, ErrorState, Notice, Query, Skeleton } from '@/components/States';
import { Text } from '@/components/Text';
import { space } from '@/components/theme';
import { RegisterForm } from '@/features/auth/RegisterForm';
import { api, errorMessage, hasCode } from '@/lib/api';
import { longDate } from '@/lib/dates';
import { successHaptic } from '@/lib/haptics';
import { callPhone } from '@/lib/links';
import { useClinic, useInvalidateAppointments, useProfessionals, useServices } from '@/lib/queries';
import { useSession } from '@/lib/session';
import { BigTime } from './BigTime';
import { BookingSummary } from './BookingSummary';
import { Calendar } from './Calendar';
import { ChoiceCard } from './ChoiceCard';
import { setHandoff, type Draft } from './handoff';
import { Progress } from './Progress';
import { TimeSlots } from './TimeSlots';
import { useAvailability } from './useAvailability';

interface Choice extends Draft {
  /** Ha pedido ver el calendario en lugar de las citas propuestas. */
  otherDays?: boolean;
  date?: string;
}
type Question = 'service' | 'quick' | 'day' | 'hour' | 'confirm';
const STEP: Record<Question, number> = { service: 1, quick: 2, day: 2, hour: 2, confirm: 3 };

interface Props {
  /** Reserva ya empezada en otra pantalla. */
  initial?: Draft;
  onInitialUsed?: () => void;
  onBooked?: (appointment: Appointment) => void;
  /** Sin sesión: salir de la reserva y entrar con una cuenta que ya existe. */
  onExit?: () => void;
  onLogin?: (draft: Draft) => void;
  safeTop?: boolean;
}

/** Una sola pregunta por pantalla: qué, cuándo y confirmar. */
export function BookingFlow({ initial, onInitialUsed, onBooked, onExit, onLogin, safeTop }: Props) {
  const { user, signIn } = useSession();
  const [choice, setChoice] = useState<Choice>({});
  const [choosingWho, setChoosingWho] = useState(false);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const clinic = useClinic();
  const services = useServices();
  const professionals = useProfessionals();
  const availability = useAvailability(choice);
  const invalidate = useInvalidateAppointments();
  const { timezone } = availability;

  const service = services.data?.find((s) => s.id === choice.serviceId);
  const eligible = (professionals.data ?? []).filter((p) =>
    service?.professionalIds.includes(p.id),
  );
  const professional = eligible.find((p) => p.id === choice.professionalId);
  const view: Question = !choice.serviceId
    ? 'service'
    : choice.startsAt
      ? 'confirm'
      : choice.date
        ? 'hour'
        : choice.otherDays
          ? 'day'
          : 'quick';
  const update = (changes: Choice) => setChoice((c) => ({ ...c, notice: undefined, ...changes }));

  const [seen, setSeen] = useState<Draft>();
  if (initial !== seen) {
    setSeen(initial);
    if (initial) setChoice(initial);
  }
  useEffect(() => {
    if (initial) onInitialUsed?.();
  }, [initial, onInitialUsed]);
  useEffect(() => scroll.current?.scrollTo({ y: 0, animated: false }), [view]);

  const booking = useMutation({
    /** Sin sesión, primero crea la cuenta; así basta un botón. */
    mutationFn: async (account: RegisterInput | null) => {
      let auth: AuthResponse | null = null;
      if (account) auth = await api.auth.register(account);
      try {
        const appointment = await api.appointments.create({
          serviceId: choice.serviceId ?? '',
          professionalId: choice.professionalId ?? null,
          startsAt: choice.startsAt ?? '',
        });
        return { auth, appointment, error: null };
      } catch (error) {
        return { auth, appointment: null, error };
      }
    },
    onSuccess: ({ auth, appointment, error }) => {
      const taken = hasCode(error, 'SLOT_TAKEN');
      if (appointment) successHaptic();
      if (auth) {
        // Al entrar, esta pantalla desaparece: se sigue desde las del paciente.
        const { serviceId, professionalId, startsAt } = choice;
        setHandoff(
          appointment
            ? { booked: appointment.id }
            : {
                draft: taken
                  ? { serviceId, professionalId, notice: 'taken' }
                  : { serviceId, professionalId, startsAt, notice: 'account' },
              },
        );
        signIn(auth);
        return;
      }
      if (appointment) {
        setChoice({});
        onBooked?.(appointment);
      } else if (taken) update({ startsAt: undefined, notice: 'taken' });
      if (appointment || taken) void invalidate();
    },
  });
  const failure = booking.error ?? booking.data?.error;

  const { reset } = booking;
  const back = useCallback(() => {
    reset();
    setChoosingWho(false);
    setChoice((c) => {
      const next = { ...c, notice: undefined };
      if (view === 'confirm') return { ...next, startsAt: undefined };
      if (view === 'hour') return { ...next, date: undefined };
      if (view === 'day') return { serviceId: c.serviceId };
      return {};
    });
  }, [view, reset]);

  // El botón atrás de Android retrocede un paso antes de salir.
  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== 'android') return;
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        if (view === 'service') return false;
        back();
        return true;
      });
      return () => sub.remove();
    }, [view, back]),
  );

  const title = {
    service: '¿Qué necesitas?',
    quick: '¿Cuándo quieres venir?',
    day: 'Elige el día',
    hour: 'Elige la hora',
    confirm: user ? '¿Está todo bien?' : 'Ya casi está',
  }[view];

  const whenBody = () => {
    if (availability.error)
      return <ErrorState error={availability.error} onRetry={() => void availability.refetch()} />;
    if (availability.isPending) return <Skeleton height={88} />;

    if (view === 'hour' && choice.date) {
      const slots = availability.slots.get(choice.date) ?? [];
      return (
        <>
          <Text variant="heading">{longDate(choice.date)}</Text>
          {slots.length ? (
            <TimeSlots
              slots={slots}
              timezone={timezone}
              onSelect={(slot) => update({ startsAt: slot.startsAt })}
            />
          ) : (
            <Empty title="No quedan horas ese día" message="Pulsa «Volver» y elige otro." />
          )}
        </>
      );
    }

    const days = [...availability.slots.keys()].sort();
    const first = days[0];
    if (view === 'quick')
      return (
        <>
          {suggestSlots(
            days.map((date) => ({ date, slots: availability.slots.get(date) ?? [] })),
            timezone,
          ).map((slot) => (
            <ChoiceCard
              key={slot.startsAt}
              title={longDate(toLocalDate(slot.startsAt, timezone))}
              detail={spokenTime(slot.startsAt, timezone)}
              onPress={() => update({ startsAt: slot.startsAt })}
            >
              <Text>{longDate(toLocalDate(slot.startsAt, timezone))}</Text>
              <BigTime startsAt={slot.startsAt} timezone={timezone} />
            </ChoiceCard>
          ))}
          {first ? (
            <Button
              label="Ver otros días y horas"
              variant="secondary"
              onPress={() => update({ otherDays: true })}
            />
          ) : (
            <Empty title="No quedan citas libres" message="Llámanos y te buscamos un hueco." />
          )}
        </>
      );
    return (
      <>
        {eligible.length > 1 && (
          <Group>
            <Row
              title="¿Con quién?"
              value={professional ? fullName(professional) : 'Me da igual'}
              onPress={() => setChoosingWho((open) => !open)}
            />
            {choosingWho &&
              [undefined, ...eligible].map((p) => (
                <Row
                  key={p?.id ?? 'any'}
                  title={p ? fullName(p) : 'Me da igual'}
                  selected={p?.id === professional?.id}
                  onPress={() => {
                    setChoosingWho(false);
                    update({ professionalId: p?.id });
                  }}
                />
              ))}
          </Group>
        )}
        {first ? (
          <>
            <Calendar
              key={choice.professionalId ?? 'any'}
              available={(d) => availability.slots.has(d)}
              initial={first}
              min={availability.today}
              max={availability.lastDate}
              onSelect={(date) => update({ date })}
            />
            <Text variant="small" tone="muted">
              Toca un día de color: son los que tienen horas libres.
            </Text>
          </>
        ) : (
          <Empty title="No quedan citas libres" message="Prueba con otra persona o llámanos." />
        )}
      </>
    );
  };

  return (
    <Screen
      safeTop={safeTop}
      scrollRef={scroll}
      onRefresh={() => Promise.all([services.refetch(), availability.refetch()])}
      footer={
        view === 'confirm' && user ? (
          <Button
            label="Confirmar cita"
            busy={booking.isPending}
            onPress={() => booking.mutate(null)}
          />
        ) : undefined
      }
    >
      <Progress step={STEP[view]} title={title} onBack={view === 'service' ? onExit : back} />
      <View style={{ gap: space.md }}>
        {choice.notice === 'taken' && (
          <Notice tone="warning">
            Esa hora acaba de ocuparla otra persona. Elige otra, por favor.
          </Notice>
        )}

        {view === 'service' && (
          <Query query={services} rows={4}>
            {(items) =>
              items.map((s) => (
                <ChoiceCard
                  key={s.id}
                  title={s.name}
                  detail={s.description}
                  note={formatPrice(s.priceCents)}
                  onPress={() => update({ serviceId: s.id })}
                />
              ))
            }
          </Query>
        )}

        {(view === 'quick' || view === 'day' || view === 'hour') && whenBody()}

        {view === 'confirm' &&
          (service && clinic.data && choice.startsAt ? (
            <>
              <BookingSummary
                clinic={clinic.data}
                service={service}
                startsAt={choice.startsAt}
                professionalName={professional && fullName(professional)}
              />
              {choice.notice === 'account' && !failure && (
                <Notice tone="warning">
                  Tu cuenta ya está creada, pero falta guardar la cita. Pulsa «Confirmar cita».
                </Notice>
              )}
              {user && !!failure && <Notice tone="danger">{errorMessage(failure)}</Notice>}
              {!user && (
                <>
                  <Text variant="heading" style={{ marginTop: space.lg }}>
                    Tus datos
                  </Text>
                  <Button
                    label="Ya tengo cuenta"
                    variant="secondary"
                    onPress={() => {
                      const { serviceId, professionalId, startsAt } = choice;
                      onLogin?.({ serviceId, professionalId, startsAt });
                    }}
                  />
                  <RegisterForm
                    submitLabel="Confirmar cita"
                    busy={booking.isPending}
                    onSubmit={(account) => booking.mutate(account)}
                  >
                    {!!failure && (
                      <Notice tone="danger">
                        {hasCode(failure, 'EMAIL_TAKEN')
                          ? 'Ese correo ya tiene cuenta. Pulsa «Ya tengo cuenta», al principio de tus datos.'
                          : errorMessage(failure)}
                      </Notice>
                    )}
                  </RegisterForm>
                </>
              )}
            </>
          ) : (
            <Skeleton />
          ))}
      </View>
      {clinic.data && (
        <Button
          label={`Prefiero llamar: ${clinic.data.phone}`}
          icon="call-outline"
          variant="link"
          onPress={() => callPhone(clinic.data.phone)}
        />
      )}
    </Screen>
  );
}
