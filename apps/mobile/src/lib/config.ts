import Constants from 'expo-constants';

function apiUrl() {
  if (process.env.EXPO_PUBLIC_API_URL) return process.env.EXPO_PUBLIC_API_URL;
  // En desarrollo, la API corre en la misma máquina que sirve el bundle.
  const host = Constants.expoConfig?.hostUri?.split(':')[0] ?? 'localhost';
  return `http://${host}:4000/api/v1`;
}
export const API_URL = apiUrl();
