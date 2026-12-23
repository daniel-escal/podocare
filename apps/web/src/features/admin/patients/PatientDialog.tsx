import {
  createPatientSchema,
  type CreatePatientInput,
  type PatientDetail,
} from '@podocare/contracts';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/session';
import { formResolver } from '../lib/forms';
import { useInvalidate } from '../lib/queries';
import { AppDialog, FormActions } from '../ui/AppDialog';
import { emptyPatient, PatientFields } from './PatientFields';

export function PatientDialog({
  patient,
  onClose,
  onSaved,
}: {
  patient?: PatientDetail;
  onClose: () => void;
  onSaved?: (patient: PatientDetail) => void;
}) {
  const invalidate = useInvalidate();
  const form = useForm<CreatePatientInput>({
    resolver: formResolver(createPatientSchema, ['email', 'adminNotes']),
    defaultValues: patient
      ? {
          firstName: patient.firstName,
          lastName: patient.lastName,
          phone: patient.phone,
          email: patient.email ?? '',
          adminNotes: patient.adminNotes ?? '',
        }
      : emptyPatient,
  });
  const mutation = useMutation({
    mutationFn: ({ email, ...rest }: CreatePatientInput) =>
      patient
        ? api.patients.update(patient.id, patient.hasAccount ? rest : { ...rest, email })
        : api.patients.create({ ...rest, email }),
    onSuccess: async (saved) => {
      toast.success(patient ? 'Cambios guardados' : 'Paciente creado');
      await invalidate('patients', 'patient', 'stats');
      onClose();
      onSaved?.(saved);
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  return (
    <AppDialog
      open
      onClose={onClose}
      title={patient ? 'Editar datos del paciente' : 'Nuevo paciente'}
      className="sm:max-w-xl"
    >
      <form
        noValidate
        className="space-y-4"
        onSubmit={form.handleSubmit((v) => mutation.mutate(v))}
      >
        <PatientFields form={form} emailLocked={patient?.hasAccount} notes />
        <FormActions>
          <Button type="button" variant="outline" onClick={onClose}>
            Volver
          </Button>
          <Button type="submit" disabled={mutation.isPending}>
            {patient ? 'Guardar cambios' : 'Crear paciente'}
          </Button>
        </FormActions>
      </form>
    </AppDialog>
  );
}
