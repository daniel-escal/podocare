import { createApiClient } from '@podocare/api-client';

export const api = createApiClient({
  baseUrl: '/api/v1',
  platform: 'web',
  onSessionExpired: () => window.dispatchEvent(new Event('podocare:session-expired')),
});
