import {
  APPOINTMENT_STATUS_LABEL,
  PAYMENT_STATUS_LABEL,
  type AppointmentStatus,
  type PaymentStatus,
} from '@podocare/contracts';
import { CalendarCheck, Check, CircleSlash, UserX, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export const STATUS_STYLE: Record<AppointmentStatus, { className: string; icon: LucideIcon }> = {
  CONFIRMED: { className: 'bg-info-soft text-info', icon: CalendarCheck },
  COMPLETED: { className: 'bg-accent text-accent-foreground', icon: Check },
  CANCELLED: { className: 'bg-secondary text-muted-foreground', icon: CircleSlash },
  NO_SHOW: { className: 'bg-warning-soft text-warning', icon: UserX },
};
const base =
  'inline-flex items-center gap-1 rounded-sm px-2 py-0.5 text-xs font-medium whitespace-nowrap';

/** El estado se distingue por icono y texto, no solo por color. */
export function StatusBadge({ status }: { status: AppointmentStatus }) {
  const { className, icon: Icon } = STATUS_STYLE[status];
  return (
    <span className={cn(base, className)}>
      <Icon className="size-3" aria-hidden />
      {APPOINTMENT_STATUS_LABEL[status]}
    </span>
  );
}
export function PaymentBadge({ status }: { status: PaymentStatus }) {
  return (
    <span
      className={cn(
        base,
        status === 'PAID'
          ? 'bg-accent text-accent-foreground'
          : status === 'PENDING'
            ? 'bg-warning-soft text-warning'
            : 'bg-secondary text-muted-foreground',
      )}
    >
      {PAYMENT_STATUS_LABEL[status]}
    </span>
  );
}
