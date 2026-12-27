import { cn } from '@/lib/utils';

export function Brand({ className }: { className?: string }) {
  return (
    <span
      className={cn('inline-flex items-center gap-2 text-xl font-bold tracking-tight', className)}
    >
      <img src="/icon.png" alt="" className="size-9 rounded-lg" />
      PodoCare
    </span>
  );
}
