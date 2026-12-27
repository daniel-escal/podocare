import { spokenTime } from '@podocare/contracts';
import { Text } from '@/components/Text';

/** La hora es lo que hay que recordar: siempre lo más grande de la cita. */
export function BigTime({
  startsAt,
  timezone,
  tone,
}: {
  startsAt: string;
  timezone: string;
  tone?: 'default' | 'onPrimary';
}) {
  const [time, ...rest] = spokenTime(startsAt, timezone).split(' ');
  return (
    <Text variant="figure" tone={tone}>
      {time}
      <Text tone={tone}> {rest.join(' ')}</Text>
    </Text>
  );
}
