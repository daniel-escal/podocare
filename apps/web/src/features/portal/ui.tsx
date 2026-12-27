import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { useEffect, useState, type ComponentProps, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { errorMessage } from '@/lib/session';
import { cn } from '@/lib/utils';

/** Buena parte de los pacientes son mayores: botones de 48 px y texto de 18 px. */
export const tall = 'h-13 rounded-2xl text-lg';
/** El botón principal del paciente, uno por pantalla. */
export const action = 'bg-action font-semibold hover:bg-action-pressed';
export const textLink =
  'inline-flex min-h-11 items-center font-medium text-primary underline underline-offset-4';

export function useTitle(title: string) {
  useEffect(() => {
    document.title = `${title} · PodoCare`;
  }, [title]);
}

export function PageTitle({ children, intro }: { children: ReactNode; intro?: ReactNode }) {
  return (
    <header className="mb-8">
      <h1 className="text-3xl font-bold tracking-tight md:text-4xl">{children}</h1>
      {intro && <p className="mt-2 max-w-prose text-muted-foreground">{intro}</p>}
    </header>
  );
}

export function Notice({
  tone = 'danger',
  children,
}: {
  tone?: 'danger' | 'warning' | 'success';
  children: ReactNode;
}) {
  const tones = {
    danger: 'bg-destructive-soft text-destructive',
    warning: 'bg-warning-soft text-warning',
    success: 'bg-accent text-accent-foreground',
  };
  return (
    <div
      role={tone === 'success' ? 'status' : 'alert'}
      className={cn('rounded-2xl px-5 py-4', tones[tone])}
    >
      {children}
    </div>
  );
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  return (
    <div role="alert" className="rounded-2xl bg-destructive-soft px-5 py-4 text-destructive">
      <p>{errorMessage(error)}</p>
      <Button variant="outline" className={cn(tall, 'mt-3 text-foreground')} onClick={onRetry}>
        Reintentar
      </Button>
    </div>
  );
}

export function ListSkeleton({ rows = 3, className }: { rows?: number; className?: string }) {
  return (
    <div role="status" aria-label="Cargando" className="space-y-3">
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className={cn('h-20 w-full rounded-3xl', className)} />
      ))}
    </div>
  );
}

export function SubmitButton({
  pending,
  children,
  className,
  disabled,
  variant,
  ...props
}: ComponentProps<typeof Button> & { pending: boolean }) {
  return (
    <Button
      type="submit"
      variant={variant}
      className={cn(tall, !variant && action, className)}
      disabled={pending || disabled}
      {...props}
    >
      {pending && <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden />}
      {children}
    </Button>
  );
}

type FieldProps = ComponentProps<'input'> & {
  label: string;
  name: string;
  error?: string;
  hint?: string;
};

export function Field({ label, error, hint, type = 'text', className, ...props }: FieldProps) {
  const [visible, setVisible] = useState(false);
  const isPassword = type === 'password';
  const id = `field-${props.name}`;
  const describedBy =
    [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined;
  return (
    <div className={cn('space-y-1.5', className)}>
      <Label htmlFor={id} className="text-lg">
        {label}
      </Label>
      <div className="relative">
        <Input
          id={id}
          type={isPassword && visible ? 'text' : type}
          aria-invalid={!!error}
          aria-describedby={describedBy}
          className={cn(tall, 'bg-card md:text-lg', isPassword && 'pr-12')}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-md text-muted-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
            aria-label={
              visible ? `Ocultar ${label.toLowerCase()}` : `Mostrar ${label.toLowerCase()}`
            }
            aria-pressed={visible}
            onClick={() => setVisible(!visible)}
          >
            {visible ? (
              <EyeOff className="size-5" aria-hidden />
            ) : (
              <Eye className="size-5" aria-hidden />
            )}
          </button>
        )}
      </div>
      {hint && (
        <p id={`${id}-hint`} className="text-base text-muted-foreground">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="text-base font-medium text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
