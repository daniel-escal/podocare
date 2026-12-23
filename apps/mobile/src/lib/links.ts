import type { PublicClinic } from '@podocare/contracts';
import * as Linking from 'expo-linking';
import { Platform } from 'react-native';

export const callPhone = (phone: string) =>
  void Linking.openURL(`tel:${phone.replace(/\s/g, '')}`).catch(() => undefined);

export function openMaps(clinic: PublicClinic) {
  const q = encodeURIComponent(`${clinic.address}, ${clinic.postalCode} ${clinic.city}`);
  const url = Platform.select({
    ios: `http://maps.apple.com/?q=${q}`,
    android: `geo:0,0?q=${q}`,
    default: `https://www.google.com/maps/search/?api=1&query=${q}`,
  });
  void Linking.openURL(url).catch(() => undefined);
}
