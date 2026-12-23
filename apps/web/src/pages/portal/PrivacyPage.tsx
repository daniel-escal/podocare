import { Notice, PageTitle, useTitle } from '@/features/portal/ui';
import { useClinic } from '@/lib/session';

const SECTIONS: [string, string[]][] = [
  [
    'Qué datos guardamos',
    [
      'Tu nombre y apellidos, correo y teléfono.',
      'Tus citas: servicio, profesional, fecha, estado, precio y, si cancelas, el motivo que escribas.',
      'La aplicación no guarda historiales médicos ni diagnósticos. No escribas datos de salud en el motivo de cancelación.',
    ],
  ],
  [
    'Para qué se usan',
    [
      'Gestionar tus reservas y tu cuenta.',
      'Enviarte confirmaciones, cambios, recordatorios y comunicados. Puedes desactivarlos en tu perfil.',
    ],
  ],
  [
    'Qué puedes hacer',
    [
      'Corregir tus datos en tu perfil.',
      'Descargar una copia de tus datos.',
      'Eliminar tu cuenta: se cancelan tus citas futuras y tus datos personales se anonimizan.',
    ],
  ],
  [
    'Condiciones de uso',
    [
      'Facilita datos veraces y no compartas tu contraseña.',
      'Cancela o cambia tu cita con antelación. Fuera del plazo, llama a la clínica.',
      'El pago se realiza en la clínica.',
    ],
  ],
];

export default function PrivacyPage() {
  useTitle('Privacidad y términos');
  const clinic = useClinic().data;
  return (
    <article className="max-w-2xl">
      <PageTitle>Privacidad y términos</PageTitle>
      <Notice tone="warning">
        Texto de demostración. Debe revisarlo un profesional del derecho antes de cualquier uso
        real.
      </Notice>
      {SECTIONS.map(([title, items]) => (
        <section key={title} className="mt-8">
          <h2 className="mb-2 text-xl font-semibold">{title}</h2>
          <ul className="list-disc space-y-2 pl-5">
            {items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
      ))}
      {clinic && (
        <p className="mt-8">
          Para cualquier duda, escribe a <span className="break-words">{clinic.email}</span> o llama
          al {clinic.phone}.
        </p>
      )}
    </article>
  );
}
