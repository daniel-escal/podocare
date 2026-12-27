// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { tokens } from '@podocare/contracts';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../index.css', import.meta.url), 'utf8');
const vars = new Map(
  [...css.matchAll(/--([\w-]+):\s*(#[0-9A-Fa-f]{6});/g)].map((m) => [m[1]!, m[2]!.toUpperCase()]),
);
const hex = (name: string) => {
  const value = vars.get(name);
  if (!value) throw new Error(`Falta --${name} en index.css`);
  return value;
};

const mapping: Record<keyof typeof tokens.color, string[]> = {
  background: ['background'],
  surface: ['card', 'popover'],
  surfaceMuted: ['secondary', 'muted'],
  border: ['border'],
  borderStrong: ['input'],
  text: ['foreground', 'card-foreground', 'popover-foreground', 'secondary-foreground'],
  textMuted: ['muted-foreground'],
  primary: ['primary', 'ring'],
  primaryPressed: [], // solo lo usa la app móvil
  onPrimary: ['primary-foreground'],
  accent: ['sea'],
  accentSoft: ['accent'],
  onAccentSoft: ['accent-foreground'],
  info: ['info'],
  infoSoft: ['info-soft'],
  warning: ['warning'],
  warningSoft: ['warning-soft'],
  danger: ['destructive'],
  dangerSoft: ['destructive-soft'],
  action: ['action'],
  actionPressed: ['action-pressed'],
  sand: ['sand'],
  sandStrong: ['sand-strong'],
};

function luminance(color: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(color.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
};

describe('tema', () => {
  it.each(Object.entries(mapping))('%s coincide con las variables CSS', (token, names) => {
    for (const name of names)
      expect(hex(name)).toBe(tokens.color[token as keyof typeof mapping].toUpperCase());
  });

  it.each([
    ['foreground', 'background'],
    ['foreground', 'card'],
    ['foreground', 'secondary'],
    ['foreground', 'accent'],
    ['muted-foreground', 'background'],
    ['muted-foreground', 'card'],
    ['muted-foreground', 'secondary'],
    ['primary-foreground', 'primary'],
    ['primary-foreground', 'destructive'],
    ['primary', 'background'],
    ['primary', 'card'],
    ['accent-foreground', 'accent'],
    ['accent-foreground', 'background'],
    ['info', 'info-soft'],
    ['warning', 'warning-soft'],
    ['destructive', 'destructive-soft'],
    ['destructive', 'card'],
    ['destructive', 'background'],
    ['primary-foreground', 'action'],
    ['foreground', 'sand'],
    ['foreground', 'sand-strong'],
    ['primary', 'sand'],
    ['muted-foreground', 'sand'],
  ])('%s sobre %s cumple AA', (fg, bg) => {
    expect(contrast(hex(fg), hex(bg))).toBeGreaterThanOrEqual(4.5);
  });
});
