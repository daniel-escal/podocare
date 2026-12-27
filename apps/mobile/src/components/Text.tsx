import { createContext, use } from 'react';
import { Text as RNText, StyleSheet, type TextProps } from 'react-native';
import { color, font } from './theme';

type Variant = 'title' | 'heading' | 'body' | 'strong' | 'small' | 'figure';
type Tone = 'default' | 'muted' | 'danger' | 'primary' | 'onPrimary';

/** Letra más grande en las pantallas de pacientes, muchos de ellos mayores. */
export const LargeText = createContext(false);

export function Text({
  variant = 'body',
  tone = 'default',
  tabular,
  style,
  ...props
}: TextProps & { variant?: Variant; tone?: Tone; tabular?: boolean }) {
  const large = use(LargeText);
  return (
    <RNText
      accessibilityRole={variant === 'title' || variant === 'heading' ? 'header' : undefined}
      {...props}
      style={[
        styles[variant],
        large && big[variant],
        tones[tone],
        tabular && styles.tabular,
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: font.bold, fontSize: 25, letterSpacing: -0.4 },
  heading: { fontFamily: font.semibold, fontSize: 18 },
  body: { fontFamily: font.regular, fontSize: 15, lineHeight: 23 },
  strong: { fontFamily: font.semibold, fontSize: 15, lineHeight: 23 },
  small: { fontFamily: font.regular, fontSize: 14, lineHeight: 20 },
  figure: {
    fontFamily: font.bold,
    fontSize: 34,
    letterSpacing: -0.5,
    fontVariant: ['tabular-nums'],
  },
  tabular: { fontVariant: ['tabular-nums'] },
});
const big = StyleSheet.create({
  title: { fontSize: 30, lineHeight: 36 },
  heading: { fontSize: 22 },
  body: { fontSize: 18, lineHeight: 26 },
  strong: { fontSize: 18, lineHeight: 26 },
  small: { fontSize: 16, lineHeight: 23 },
  figure: { fontSize: 42 },
});
const tones = StyleSheet.create({
  default: { color: color.text },
  muted: { color: color.textMuted },
  danger: { color: color.danger },
  primary: { color: color.primary },
  onPrimary: { color: color.onPrimary },
});
