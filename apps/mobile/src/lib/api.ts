import { ApiError, createApiClient } from '@podocare/api-client';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { API_URL } from './config';

const KEY = 'podocare.refresh';

// La web solo se usa para demos: ahí no existe almacén seguro.
const refreshStore =
  Platform.OS === 'web'
    ? {
        get: async () => globalThis.sessionStorage?.getItem(KEY) ?? null,
        set: async (token: string | null) => {
          if (token) globalThis.sessionStorage?.setItem(KEY, token);
          else globalThis.sessionStorage?.removeItem(KEY);
        },
      }
    : {
        get: () => SecureStore.getItemAsync(KEY),
        set: (token: string | null) =>
          token ? SecureStore.setItemAsync(KEY, token) : SecureStore.deleteItemAsync(KEY),
      };

const expiredListeners = new Set<() => void>();
export function onSessionExpired(listener: () => void) {
  expiredListeners.add(listener);
  return () => void expiredListeners.delete(listener);
}

export const api = createApiClient({
  baseUrl: API_URL,
  platform: 'mobile',
  refreshStore,
  onSessionExpired: () => expiredListeners.forEach((l) => l()),
});

export const errorMessage = (e: unknown) =>
  e instanceof ApiError ? e.message : 'Algo ha fallado. Inténtalo de nuevo.';
export const isOffline = (e: unknown) => e instanceof ApiError && e.code === 'NETWORK';
export const hasCode = (e: unknown, code: string) => e instanceof ApiError && e.code === code;
