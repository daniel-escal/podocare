import { spokenTime } from '@podocare/contracts';

/** La hora es lo que hay que recordar: siempre lo más grande de la cita. */
export function BigTime({ startsAt, timezone }: { startsAt: string; timezone: string }) {
  const [time, ...rest] = spokenTime(startsAt, timezone).split(' ');
  return (
    <span className="block text-xl tabular-nums">
      <span className="text-4xl font-bold">{time}</span> {rest.join(' ')}
    </span>
  );
}
