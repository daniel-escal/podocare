import type { Appointment, PublicClinic } from '@podocare/contracts';

const stamp = (iso: string | Date) =>
  new Date(iso)
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}/, '');
const escape = (s: string) =>
  s.replace(/\\/g, '\\\\').replace(/[;,]/g, '\\$&').replace(/\r?\n/g, '\\n');

export function buildIcs(appointment: Appointment, clinic: PublicClinic) {
  const { professional, service } = appointment;
  const description = [
    `Con ${professional.firstName} ${professional.lastName}`,
    service.preparation,
    `Teléfono: ${clinic.phone}`,
  ]
    .filter(Boolean)
    .join('\n');
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//PodoCare//Citas//ES',
    'BEGIN:VEVENT',
    `UID:${appointment.id}@podocare`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(appointment.startsAt)}`,
    `DTEND:${stamp(appointment.endsAt)}`,
    `SUMMARY:${escape(`${service.name} · ${clinic.name}`)}`,
    `LOCATION:${escape(`${clinic.address}, ${clinic.postalCode} ${clinic.city}`)}`,
    `DESCRIPTION:${escape(description)}`,
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}

export function downloadFile(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}
