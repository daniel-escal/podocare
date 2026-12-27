/** Se decide al compilar la web: solo la imagen de la demo pública define VITE_DEMO. */
export const isDemo = import.meta.env.VITE_DEMO === 'true';

export function DemoBanner() {
  if (!isDemo) return null;
  return (
    <aside aria-label="Sobre esta página" className="bg-foreground px-4 py-2 text-background">
      <p className="mx-auto max-w-5xl text-base">
        Proyecto de portafolio: la clínica no existe y las reservas se borran. Pruébala con datos
        inventados.{' '}
        <a
          href="https://github.com/daniel-escal/podocare"
          className="font-semibold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-background"
        >
          Ver el código
        </a>
      </p>
    </aside>
  );
}
