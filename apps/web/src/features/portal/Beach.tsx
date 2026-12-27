import franja from '@/assets/franja.webp';
import huellas from '@/assets/huellas.webp';
import orillaMovil from '@/assets/orilla-movil.webp';
import orilla from '@/assets/orilla.webp';
import { cn } from '@/lib/utils';

/** Fotos de la orilla, decorativas. Se generan con docs/marca/playa.mjs. */
export function Beach({ className }: { className?: string }) {
  return (
    <picture>
      <source media="(min-width: 64rem)" srcSet={orilla} />
      <img
        src={orillaMovil}
        alt=""
        fetchPriority="high"
        className={cn('size-full object-cover object-bottom lg:object-[58%]', className)}
      />
    </picture>
  );
}

/** Agua que llega desde arriba y se recorta en la espuma. */
export function WaveEdge({ className }: { className?: string }) {
  return (
    <img src={franja} alt="" className={cn('block h-10 w-full object-cover md:h-14', className)} />
  );
}

export function Footprints({ className }: { className?: string }) {
  return <img src={huellas} alt="" className={cn('w-full object-cover', className)} />;
}
