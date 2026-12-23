import {
  announcementSchema,
  updateClinicSchema,
  type AnnouncementInput,
  type ClinicSettings,
  type UpdateClinicInput,
} from '@podocare/contracts';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/session';
import { formResolver } from '../lib/forms';
import { useInvalidate } from '../lib/queries';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { Field } from '../ui/Field';
import { SwitchRow } from '../ui/SwitchRow';
import { useSettingsMutation } from './useSettingsMutation';

const TOGGLES = [
  ['emailEnabled', 'Avisos por correo', 'Confirmaciones y cambios de cita.'],
  ['pushEnabled', 'Avisos en el móvil', 'Notificaciones de la aplicación.'],
  ['remindersEnabled', 'Recordatorios', 'Antes de cada cita.'],
] as const;

export function Notices({ settings }: { settings: ClinicSettings }) {
  return (
    <div className="max-w-2xl space-y-8">
      <NotificationSettings settings={settings} />
      <Announcement />
    </div>
  );
}

function NotificationSettings({ settings }: { settings: ClinicSettings }) {
  const form = useForm<UpdateClinicInput>({
    resolver: formResolver(updateClinicSchema),
    defaultValues: { reminderHoursBefore: settings.reminderHoursBefore },
  });
  const toggle = useSettingsMutation(api.clinic.update, 'Avisos guardados');
  return (
    <section>
      <h2 className="mb-1 font-semibold">Qué se envía</h2>
      <div className="divide-y border-y">
        {TOGGLES.map(([name, label, hint]) => (
          <SwitchRow
            key={name}
            label={label}
            hint={hint}
            checked={settings[name]}
            disabled={toggle.isPending}
            onChange={(v) => toggle.mutate({ [name]: v })}
          />
        ))}
      </div>
      <form
        noValidate
        className="mt-3 flex flex-wrap items-end gap-2"
        onSubmit={form.handleSubmit((v) => toggle.mutate(v))}
      >
        <Field
          label="Recordar la cita con (horas de antelación)"
          error={form.formState.errors.reminderHoursBefore && 'Entre 1 y 168 horas'}
        >
          {(f) => (
            <Input
              {...f}
              type="number"
              min={1}
              max={168}
              className="h-11 w-28 md:h-9"
              {...form.register('reminderHoursBefore', { valueAsNumber: true })}
            />
          )}
        </Field>
        <Button type="submit" variant="outline" className="h-11 md:h-9" disabled={toggle.isPending}>
          Guardar antelación
        </Button>
      </form>
    </section>
  );
}

function Announcement() {
  const invalidate = useInvalidate();
  const [draft, setDraft] = useState<AnnouncementInput | null>(null);
  const form = useForm<AnnouncementInput>({
    resolver: formResolver(announcementSchema),
    defaultValues: { title: '', body: '' },
  });
  const { errors } = form.formState;
  const send = useMutation({
    mutationFn: api.notifications.announce,
    onSuccess: async ({ recipients }) => {
      toast.success(`Aviso enviado a ${recipients} ${recipients === 1 ? 'paciente' : 'pacientes'}`);
      form.reset();
      setDraft(null);
      await invalidate('audit');
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  return (
    <section>
      <h2 className="font-semibold">Enviar un aviso</h2>
      <p className="mb-3 text-muted-foreground">
        Llega a todos los pacientes con cuenta que aceptan avisos.
      </p>
      <form noValidate className="space-y-3" onSubmit={form.handleSubmit(setDraft)}>
        <Field label="Título" error={errors.title?.message}>
          {(f) => (
            <Input {...f} maxLength={100} className="h-11 md:h-9" {...form.register('title')} />
          )}
        </Field>
        <Field label="Mensaje" error={errors.body?.message}>
          {(f) => <Textarea {...f} maxLength={500} {...form.register('body')} />}
        </Field>
        <Button type="submit" variant="outline" className="h-11 md:h-9">
          Revisar y enviar
        </Button>
      </form>
      <ConfirmDialog
        open={!!draft}
        title="Enviar aviso a todos los pacientes"
        description={
          draft && (
            <>
              Lo recibirán todos los pacientes que aceptan avisos y no se puede deshacer.{' '}
              <strong className="mt-2 block text-foreground">{draft.title}</strong>
              {draft.body}
            </>
          )
        }
        confirmLabel="Enviar aviso"
        pending={send.isPending}
        onCancel={() => setDraft(null)}
        onConfirm={() => draft && send.mutate(draft)}
      />
    </section>
  );
}
