import { useMutation } from '@tanstack/react-query';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { errorMessage } from '@/lib/session';
import { useInvalidate } from '../lib/queries';

/** Guardar cualquier ajuste de la clínica y refrescar lo que depende de él. */
export function useSettingsMutation<T>(
  run: (input: T) => Promise<unknown>,
  done: string,
  after?: () => void,
) {
  const invalidate = useInvalidate();
  const client = useQueryClient();
  return useMutation({
    mutationFn: run,
    onSuccess: async () => {
      toast.success(done);
      after?.();
      await Promise.all([
        invalidate('settings', 'availability'),
        client.invalidateQueries({ queryKey: ['clinic'] }),
      ]);
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
}
