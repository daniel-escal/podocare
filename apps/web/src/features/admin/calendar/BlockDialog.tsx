import {
  createExceptionSchema,
  fullName,
  type CreateExceptionInput,
  type Professional,
} from '@podocare/contracts';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/session';
import { formResolver } from '../lib/forms';
import { useInvalidate } from '../lib/queries';
import { localToIso, today } from '../lib/time';
import { AppDialog, FormActions } from '../ui/AppDialog';
import { Field } from '../ui/Field';
import { NativeSelect } from '../ui/NativeSelect';

interface BlockForm {
  professionalId: string;
  fromDate: string;
  fromTime: string;
  toDate: string;
  toTime: string;
  kind: 'BLOCK' | 'VACATION';
  reason: string;
}

const toInput = (v: BlockForm, tz: string): CreateExceptionInput => ({
  startsAt: localToIso(v.fromDate, v.fromTime, tz),
  endsAt: localToIso(v.toDate, v.toTime, tz),
  kind: v.kind,
  reason: v.reason.trim() || null,
});

/** El formulario trabaja en hora local; la validación final es la del contrato. */
const blockSchema = (tz: string) =>
  z
    .object({
      professionalId: z.string().min(1, 'Elige un profesional'),
      fromDate: z.string().min(1, 'Indica la fecha'),
      fromTime: z.string().min(1, 'Indica la hora'),
      toDate: z.string().min(1, 'Indica la fecha'),
      toTime: z.string().min(1, 'Indica la hora'),
      kind: z.enum(['BLOCK', 'VACATION']),
      reason: z.string().max(120, 'Máximo 120 caracteres'),
    })
    .superRefine((v, ctx) => {
      if (!v.fromDate || !v.fromTime || !v.toDate || !v.toTime) return;
      const parsed = createExceptionSchema.safeParse(toInput(v, tz));
      if (!parsed.success)
        ctx.addIssue({
          code: 'custom',
          path: ['toTime'],
          message: parsed.error.issues[0]?.message ?? 'Revisa las fechas',
        });
    });

export function BlockDialog({
  tz,
  professionals,
  professionalId,
  date,
  onClose,
}: {
  tz: string;
  professionals: Professional[];
  professionalId?: string;
  date?: string;
  onClose: () => void;
}) {
  const invalidate = useInvalidate();
  const start = date ?? today(tz);
  const form = useForm<BlockForm>({
    resolver: formResolver(blockSchema(tz)),
    defaultValues: {
      professionalId: professionalId ?? (professionals.length === 1 ? professionals[0]?.id : ''),
      fromDate: start,
      fromTime: '09:00',
      toDate: start,
      toTime: '14:00',
      kind: 'BLOCK',
      reason: '',
    },
  });
  const { errors } = form.formState;
  const mutation = useMutation({
    mutationFn: (v: BlockForm) => api.professionals.addException(v.professionalId, toInput(v, tz)),
    onSuccess: async () => {
      toast.success('Horario bloqueado');
      await invalidate('exceptions', 'availability');
      onClose();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const input = (
    name: 'fromDate' | 'fromTime' | 'toDate' | 'toTime',
    label: string,
    type: string,
  ) => (
    <Field label={label} error={errors[name]?.message}>
      {(f) => <Input {...f} type={type} className="h-11 md:h-9" {...form.register(name)} />}
    </Field>
  );

  return (
    <AppDialog
      open
      onClose={onClose}
      title="Bloquear horario"
      description="No se podrán reservar citas en este periodo."
    >
      <form
        noValidate
        className="space-y-4"
        onSubmit={form.handleSubmit((v) => mutation.mutate(v))}
      >
        <Field label="Profesional" error={errors.professionalId?.message}>
          {(f) => (
            <NativeSelect {...f} {...form.register('professionalId')}>
              <option value="">Elige un profesional</option>
              {professionals.map((p) => (
                <option key={p.id} value={p.id}>
                  {fullName(p)}
                </option>
              ))}
            </NativeSelect>
          )}
        </Field>
        <div className="grid grid-cols-2 gap-3">
          {input('fromDate', 'Desde el día', 'date')}
          {input('fromTime', 'Desde las', 'time')}
          {input('toDate', 'Hasta el día', 'date')}
          {input('toTime', 'Hasta las', 'time')}
        </div>
        <Field label="Tipo">
          {(f) => (
            <NativeSelect {...f} {...form.register('kind')}>
              <option value="BLOCK">Bloqueo</option>
              <option value="VACATION">Vacaciones</option>
            </NativeSelect>
          )}
        </Field>
        <Field label="Motivo (opcional)" error={errors.reason?.message}>
          {(f) => <Input {...f} className="h-11 md:h-9" {...form.register('reason')} />}
        </Field>
        <FormActions>
          <Button type="button" variant="outline" onClick={onClose}>
            Volver
          </Button>
          <Button type="submit" disabled={mutation.isPending}>
            Bloquear horario
          </Button>
        </FormActions>
      </form>
    </AppDialog>
  );
}
