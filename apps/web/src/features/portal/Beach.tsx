import { cn } from '@/lib/utils';

/** Dibujos de la marca, decorativos. Los originales están en docs/marca. */
function Foot({ transform }: { transform?: string }) {
  return (
    <g transform={transform}>
      <path d="M50 62C74 57 90 72 87 98C84 120 76 132 76 154C77 180 71 210 49 211C27 212 23 190 28 170C34 148 22 130 16 108C11 80 26 66 50 62Z" />
      <ellipse cx="24" cy="40" rx="13" ry="18" />
      <ellipse cx="48" cy="29" rx="9.5" ry="13" />
      <ellipse cx="66" cy="33" rx="8.5" ry="11.5" />
      <ellipse cx="81" cy="43" rx="7.5" ry="10" />
      <ellipse cx="92" cy="57" rx="6.5" ry="8.5" />
    </g>
  );
}

export function Footprint({ className }: { className?: string }) {
  return (
    <svg viewBox="8 20 92 194" aria-hidden className={cn('w-auto fill-current', className)}>
      <Foot />
    </svg>
  );
}

const WALK = [
  'translate(72.5 504.7) rotate(13) scale(0.4 0.4) translate(-50 -110)',
  'translate(51.8 407.6) rotate(13) scale(-0.4 0.4) translate(-50 -110)',
  'translate(113.0 329.3) rotate(13) scale(0.4 0.4) translate(-50 -110)',
  'translate(92.3 232.2) rotate(13) scale(-0.4 0.4) translate(-50 -110)',
  'translate(153.4 154.0) rotate(13) scale(0.4 0.4) translate(-50 -110)',
  'translate(132.8 56.8) rotate(13) scale(-0.4 0.4) translate(-50 -110)',
];

/** Paseo visto desde arriba, con el mar a la derecha hasta el borde. */
export function Beach({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn(
        'overflow-hidden bg-[linear-gradient(90deg,transparent_50%,#0f9bb0_50%)]',
        className,
      )}
    >
      <svg viewBox="0 0 560 520" className="h-full w-auto max-w-none">
        <path fill="#ffd877" d="M0 0H470V520H0Z" />
        <path fill="#ffe9ae" d="M160 0C110 90 240 150 210 250S300 400 250 520H560V0Z" />
        <path fill="#fff" d="M210 0C170 90 290 160 260 250S350 400 305 520H560V0Z" />
        <path fill="#3cc3cf" d="M232 0C194 90 314 160 284 250S372 400 330 520H560V0Z" />
        <path fill="#0f9bb0" d="M350 0C310 100 420 170 395 260S470 410 435 520H561V0Z" />
        <g fill="#e0a83a">
          {WALK.map((t) => (
            <Foot key={t} transform={t} />
          ))}
        </g>
      </svg>
    </div>
  );
}

/** La misma orilla en horizontal, para pantallas estrechas. */
export function Shore({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 390 144"
      preserveAspectRatio="none"
      aria-hidden
      className={cn('w-full', className)}
    >
      <path fill="#ffe9ae" d="M0 26C70 -8 150 64 235 32S340 0 390 36V144H0Z" />
      <path fill="#fff" d="M0 50C70 16 150 88 235 56S340 24 390 60V144H0Z" />
      <path fill="#3cc3cf" d="M0 64C70 30 150 102 235 70S340 38 390 74V144H0Z" />
      <path fill="#0f9bb0" d="M0 118C80 84 160 142 240 116S350 92 390 122V144H0Z" />
    </svg>
  );
}

/** Borde de ola: el color de `className` cae sobre lo que haya debajo. */
export function WaveEdge({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 390 34"
      preserveAspectRatio="none"
      aria-hidden
      className={cn('block w-full fill-current', className)}
    >
      <path d="M0 0H390V16C340 36 295 8 245 20S147 33 98 18S28 12 0 25Z" />
    </svg>
  );
}
