import type { CreatePatientInput } from '@podocare/contracts';
import type { UseFormReturn } from 'react-hook-form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Field } from '../ui/Field';

export const emptyPatient: CreatePatientInput = {
  firstName: '',
  lastName: '',
  phone: '',
  email: '',
  adminNotes: '',
};

export function PatientFields({
  form,
  emailLocked,
  notes,
}: {
  form: UseFormReturn<CreatePatientInput>;
  emailLocked?: boolean;
  notes?: boolean;
}) {
  const {
    register,
    formState: { errors },
  } = form;
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Field label="Nombre" error={errors.firstName?.message}>
        {(f) => (
          <Input {...f} autoComplete="off" className="h-11 md:h-9" {...register('firstName')} />
        )}
      </Field>
      <Field label="Apellidos" error={errors.lastName?.message}>
        {(f) => (
          <Input {...f} autoComplete="off" className="h-11 md:h-9" {...register('lastName')} />
        )}
      </Field>
      <Field label="Teléfono" error={errors.phone?.message}>
        {(f) => (
          <Input
            {...f}
            type="tel"
            autoComplete="off"
            className="h-11 md:h-9"
            {...register('phone')}
          />
        )}
      </Field>
      <Field
        label="Correo (opcional)"
        error={errors.email?.message}
        hint={emailLocked ? 'Tiene cuenta: el correo no se puede cambiar aquí.' : undefined}
      >
        {(f) => (
          <Input
            {...f}
            type="email"
            autoComplete="off"
            className="h-11 md:h-9"
            readOnly={emailLocked}
            {...register('email')}
          />
        )}
      </Field>
      {notes && (
        <Field
          label="Notas administrativas (opcional)"
          className="sm:col-span-2"
          error={errors.adminNotes?.message}
          hint="No anotes datos clínicos."
        >
          {(f) => <Textarea {...f} {...register('adminNotes')} />}
        </Field>
      )}
    </div>
  );
}
