import { tokens } from '@podocare/contracts';
import { StyleSheet } from 'react-native';

export const { color, radius, space } = tokens;
/** Con letras propias, cada grosor es una familia distinta. */
export const font = {
  regular: 'Lexend_400Regular',
  semibold: 'Lexend_600SemiBold',
  bold: 'Lexend_700Bold',
} as const;
export const TOUCH = 44;
export const hairline = StyleSheet.hairlineWidth;
