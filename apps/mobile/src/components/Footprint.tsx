import { Image, type ColorValue } from 'react-native';
import footprint from '../../assets/footprint.png';
import { color } from './theme';

/** Huella de la marca. Decorativa: el texto de al lado siempre dice lo mismo. */
export function Footprint({
  size,
  tint = color.action,
  opacity = 1,
}: {
  size: number;
  tint?: ColorValue;
  opacity?: number;
}) {
  return (
    <Image
      source={footprint}
      tintColor={tint}
      resizeMode="contain"
      style={{ height: size, width: size / 2, opacity }}
      alt=""
    />
  );
}
