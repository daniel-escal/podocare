import { createContext, use } from 'react';
import { Text as RNText, StyleSheet, type TextProps } from 'react-native';
import { color } from './theme';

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
  title: { fontSize: 26, fontWeight: '700', letterSpacing: -0.3 },
  heading: { fontSize: 19, fontWeight: '600' },
  body: { fontSize: 16, lineHeight: 23 },
  strong: { fontSize: 16, fontWeight: '600', lineHeight: 23 },
  small: { fontSize: 14, lineHeight: 20 },
  figure: { fontSize: 34, fontWeight: '700', letterSpacing: -0.5, fontVariant: ['tabular-nums'] },
  tabular: { fontVariant: ['tabular-nums'] },
});
const big = StyleSheet.create({
  title: { fontSize: 28 },
  heading: { fontSize: 22 },
  body: { fontSize: 18, lineHeight: 26 },
  strong: { fontSize: 18, lineHeight: 26 },
  small: { fontSize: 16, lineHeight: 23 },
  figure: {},
});
const tones = StyleSheet.create({
  default: { color: color.text },
  muted: { color: color.textMuted },
  danger: { color: color.danger },
  primary: { color: color.primary },
  onPrimary: { color: color.onPrimary },
});
