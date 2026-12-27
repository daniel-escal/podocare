/** Tokens visuales compartidos por web (variables CSS) y móvil (StyleSheet). */
export const tokens = {
  color: {
    background: '#FFFDF7',
    surface: '#FFFFFF',
    surfaceMuted: '#F8F1E0',
    border: '#EADFC6',
    borderStrong: '#6F8A94',
    text: '#0C3547',
    textMuted: '#3F6272',
    primary: '#0B6E80',
    primaryPressed: '#085564',
    onPrimary: '#FFFFFF',
    accent: '#3CC3CF',
    accentSoft: '#DDF3F4',
    onAccentSoft: '#0A5563',
    info: '#2B5C8A',
    infoSoft: '#E2ECF5',
    warning: '#7A4B00',
    warningSoft: '#FFE3B0',
    danger: '#A3123F',
    dangerSoft: '#FBE3EA',
    /** Botón principal del paciente. El panel usa `primary`. */
    action: '#C8341A',
    actionPressed: '#A32812',
    /** Arena: opciones que se tocan y fondos de la portada. */
    sand: '#FFF0C9',
    sandStrong: '#FFD877',
  },
  radius: { sm: 8, md: 16, lg: 24 },
  space: { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 },
} as const;
