import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

/** Select nativo: en móvil abre el selector del sistema y funciona con teclado sin más. */
export function NativeSelect({ className, ...props }: ComponentProps<'select'>) {
  return (
    <select
      className={cn(
        'h-11 w-full min-w-0 rounded-md border border-input bg-card px-3 text-base outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50 aria-invalid:border-destructive md:h-9 md:text-sm',
        className,
      )}
      {...props}
    />
  );
}
