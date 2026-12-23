import {
  MANUAL_PAYMENT_METHODS,
  PAYMENT_METHOD_LABEL,
  formatPrice,
  type Appointment,
  type RecordPaymentInput,
} from '@podocare/contracts';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Field } from '../ui/Field';
import { NativeSelect } from '../ui/NativeSelect';

export interface AppointmentHandlers {
  onCancel: (reason: string) => void;
  onReschedule: () => void;
  onComplete: () => void;
  onNoShow: () => void;
  onPayment: (method: RecordPaymentInput['method']) => void;
  onRefund: () => void;
}

/** Solo se ofrecen las acciones que el servidor permite en `permissions`. */
export function AppointmentActions({
  appointment,
  pending,
  onCancel,
  onReschedule,
  onComplete,
  onNoShow,
  onPayment,
  onRefund,
}: AppointmentHandlers & {
  appointment: Appointment;
  pending?: boolean;
}) {
  const { canCancel, canReschedule, canComplete, canMarkNoShow, canRecordPayment, canRefund } =
    appointment.permissions;
  const [cancelling, setCancelling] = useState(false);
  const [reason, setReason] = useState('');
  const [method, setMethod] = useState<RecordPaymentInput['method']>('CARD_TERMINAL');
  if (!Object.values(appointment.permissions).some(Boolean)) return null;

  if (cancelling && canCancel) {
    return (
      <form
        className="space-y-3 border-t pt-4"
        onSubmit={(e) => {
          e.preventDefault();
          onCancel(reason.trim());
        }}
      >
        <Field label="Motivo de la cancelación (opcional)">
          {(f) => (
            <Textarea
              {...f}
              autoFocus
              maxLength={200}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          )}
        </Field>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" variant="destructive" className="h-11 md:h-9" disabled={pending}>
            Confirmar cancelación
          </Button>
          <Button
            type="button"
            variant="outline"
            className="h-11 md:h-9"
            onClick={() => setCancelling(false)}
          >
            Volver
          </Button>
        </div>
      </form>
    );
  }

  return (
    <div className="space-y-4 border-t pt-4">
      {canRecordPayment && (
        <div className="flex flex-wrap items-end gap-2">
          <Field label="Método de pago" className="flex-1">
            {(f) => (
              <NativeSelect
                {...f}
                value={method}
                onChange={(e) =>
                  setMethod(MANUAL_PAYMENT_METHODS.find((m) => m === e.target.value) ?? method)
                }
              >
                {MANUAL_PAYMENT_METHODS.map((m) => (
                  <option key={m} value={m}>
                    {PAYMENT_METHOD_LABEL[m]}
                  </option>
                ))}
              </NativeSelect>
            )}
          </Field>
          <Button
            variant="outline"
            className="h-11 md:h-9"
            disabled={pending}
            onClick={() => onPayment(method)}
          >
            Registrar pago de{' '}
            {formatPrice(appointment.payment?.amountCents ?? appointment.priceCents)}
          </Button>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        {canComplete && (
          <Button className="h-11 md:h-9" disabled={pending} onClick={onComplete}>
            Marcar como completada
          </Button>
        )}
        {canReschedule && (
          <Button
            variant="outline"
            className="h-11 md:h-9"
            disabled={pending}
            onClick={onReschedule}
          >
            Cambiar fecha u hora
          </Button>
        )}
        {canMarkNoShow && (
          <Button variant="outline" className="h-11 md:h-9" disabled={pending} onClick={onNoShow}>
            Marcar que no asistió
          </Button>
        )}
        {canRefund && (
          <Button variant="outline" className="h-11 md:h-9" disabled={pending} onClick={onRefund}>
            Anotar devolución
          </Button>
        )}
        {canCancel && (
          <Button
            variant="ghost"
            className="h-11 text-destructive hover:text-destructive md:h-9"
            disabled={pending}
            onClick={() => setCancelling(true)}
          >
            Cancelar cita
          </Button>
        )}
      </div>
    </div>
  );
}
