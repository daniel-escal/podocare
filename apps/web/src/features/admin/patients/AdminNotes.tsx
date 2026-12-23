import type { PatientDetail } from '@podocare/contracts';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/session';
import { useInvalidate } from '../lib/queries';

export function AdminNotes({ patient }: { patient: PatientDetail }) {
  const [text, setText] = useState(patient.adminNotes ?? '');
  const invalidate = useInvalidate();
  const mutation = useMutation({
    mutationFn: () => api.patients.update(patient.id, { adminNotes: text.trim() || null }),
    onSuccess: async () => {
      toast.success('Notas guardadas');
      await invalidate('patient');
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const changed = text.trim() !== (patient.adminNotes ?? '');
  return (
    <form
      className="space-y-2"
      onSubmit={(e) => {
        e.preventDefault();
        mutation.mutate();
      }}
    >
      <h2 className="font-semibold">
        <label htmlFor="notas">Notas administrativas</label>
      </h2>
      <Textarea
        id="notas"
        className="bg-card"
        maxLength={1000}
        value={text}
        onChange={(e) => setText(e.target.value)}
        aria-describedby="notas-ayuda"
      />
      <p id="notas-ayuda" className="text-xs text-muted-foreground">
        Preferencias de contacto o de pago. No anotes datos clínicos.
      </p>
      <Button
        type="submit"
        variant="outline"
        className="h-11 md:h-9"
        disabled={!changed || mutation.isPending}
      >
        Guardar notas
      </Button>
    </form>
  );
}
