import type { NotificationPreferences } from '@podocare/contracts';
import { useMutation } from '@tanstack/react-query';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { api } from '@/lib/api';
import { errorMessage, useSession, useUser } from '@/lib/session';
import { Notice } from '../ui';

const OPTIONS: [keyof NotificationPreferences, string, string][] = [
  ['emailEnabled', 'Avisos por correo', 'Confirmaciones y cambios de tus citas.'],
  ['pushEnabled', 'Avisos en el móvil', 'Solo si usas la aplicación móvil.'],
  ['remindersEnabled', 'Recordatorios', 'Un aviso antes de cada cita.'],
  ['announcementsEnabled', 'Comunicados de la clínica', 'Novedades y avisos generales.'],
];

export function PreferencesForm() {
  const user = useUser();
  const { updateUser } = useSession();
  const save = useMutation({
    mutationFn: api.notifications.updatePreferences,
    onSuccess: (preferences) => updateUser({ ...user, preferences }),
  });
  return (
    <div>
      <p className="mb-2 text-muted-foreground">Los cambios se guardan al momento.</p>
      <ul className="divide-y border-y">
        {OPTIONS.map(([key, label, hint]) => (
          <li key={key} className="flex items-center gap-4">
            <Label htmlFor={key} className="block min-h-14 flex-1 cursor-pointer py-3 text-base">
              {label}
              <span id={`${key}-hint`} className="mt-1 block font-normal text-muted-foreground">
                {hint}
              </span>
            </Label>
            <Switch
              id={key}
              aria-describedby={`${key}-hint`}
              checked={user.preferences[key]}
              disabled={save.isPending}
              onCheckedChange={(checked) => save.mutate({ [key]: checked })}
            />
          </li>
        ))}
      </ul>
      {save.isError && (
        <div className="mt-3">
          <Notice>{errorMessage(save.error)}</Notice>
        </div>
      )}
    </div>
  );
}
