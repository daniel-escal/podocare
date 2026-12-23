import { zodResolver } from '@hookform/resolvers/zod';
import { deleteAccountSchema } from '@podocare/contracts';
import { useMutation } from '@tanstack/react-query';
import { Download } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { api } from '@/lib/api';
import { errorMessage, useSession } from '@/lib/session';
import { cn } from '@/lib/utils';
import { spanishErrors } from '../form';
import { downloadFile } from '../ics';
import { Field, Notice, SubmitButton, tall } from '../ui';

function DeleteDialog({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate();
  const { signOut } = useSession();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(deleteAccountSchema, spanishErrors),
    defaultValues: { password: '' },
  });
  const remove = useMutation({
    mutationFn: (data: { password: string }) => api.auth.deleteAccount(data.password),
    onSuccess: async () => {
      await navigate('/');
      await signOut();
      toast.success('Cuenta eliminada');
    },
  });
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent showCloseButton={false} className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl leading-tight">¿Eliminar tu cuenta?</DialogTitle>
          <DialogDescription className="text-base">
            Se cancelarán tus citas futuras, tus datos personales se anonimizarán y no podrás volver
            a entrar. No se puede deshacer.
          </DialogDescription>
        </DialogHeader>
        <form
          noValidate
          className="space-y-4"
          onSubmit={handleSubmit((data) => remove.mutate(data))}
        >
          <Field
            label="Tu contraseña"
            type="password"
            autoComplete="current-password"
            error={errors.password?.message}
            {...register('password')}
          />
          {remove.isError && <Notice>{errorMessage(remove.error)}</Notice>}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              className={cn(tall, 'border-input')}
              onClick={onClose}
            >
              Conservar mi cuenta
            </Button>
            <SubmitButton variant="destructive" pending={remove.isPending}>
              Eliminar cuenta
            </SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function DataSection() {
  const [deleting, setDeleting] = useState(false);
  const download = useMutation({
    mutationFn: api.patients.exportMe,
    onSuccess: (data) =>
      downloadFile('mis-datos-podocare.json', JSON.stringify(data, null, 2), 'application/json'),
  });
  return (
    <div className="space-y-6">
      <div>
        <p className="mb-3">Descarga una copia de tus datos y citas en un archivo JSON.</p>
        <Button
          variant="outline"
          className={cn(tall, 'border-input')}
          disabled={download.isPending}
          onClick={() => download.mutate()}
        >
          <Download aria-hidden />
          Descargar mis datos
        </Button>
        {download.isError && (
          <div className="mt-3">
            <Notice>{errorMessage(download.error)}</Notice>
          </div>
        )}
      </div>
      <div className="border-t pt-6">
        <p className="mb-3">
          Al eliminar la cuenta se cancelan tus citas futuras y se anonimizan tus datos personales.
        </p>
        <Button
          variant="outline"
          className={cn(
            tall,
            'border-destructive text-destructive hover:bg-destructive-soft hover:text-destructive',
          )}
          onClick={() => setDeleting(true)}
        >
          Eliminar mi cuenta
        </Button>
      </div>
      {deleting && <DeleteDialog onClose={() => setDeleting(false)} />}
    </div>
  );
}
