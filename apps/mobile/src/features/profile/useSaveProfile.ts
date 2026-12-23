import type { UpdateMyProfileInput } from '@podocare/contracts';
import { useMutation } from '@tanstack/react-query';
import { api, errorMessage } from '@/lib/api';
import { useSession, useUser } from '@/lib/session';

export function useSaveProfile() {
  const user = useUser();
  const { updateUser } = useSession();
  const mutation = useMutation({
    mutationFn: (input: UpdateMyProfileInput) => api.patients.updateMe(input),
    onSuccess: updateUser,
  });
  return {
    user,
    busy: mutation.isPending,
    error: mutation.error ? errorMessage(mutation.error) : null,
    saved: mutation.isSuccess,
    save: (input: UpdateMyProfileInput) =>
      mutation.mutateAsync(input).then(
        () => true,
        () => false,
      ),
  };
}
