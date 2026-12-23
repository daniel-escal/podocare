import { Ionicons } from '@expo/vector-icons';
import type { UseQueryResult } from '@tanstack/react-query';
import { useEffect, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Platform, StyleSheet, View } from 'react-native';
import { errorMessage, isOffline } from '@/lib/api';
import { Button, type IconName } from './Button';
import { Text } from './Text';
import { color, radius, space } from './theme';

export function Skeleton({ rows = 3, height = 64 }: { rows?: number; height?: number }) {
  const [opacity] = useState(() => new Animated.Value(1));
  useEffect(() => {
    let loop: Animated.CompositeAnimation | undefined;
    let active = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (reduce || !active) return;
      const step = (toValue: number) =>
        Animated.timing(opacity, {
          toValue,
          duration: 700,
          useNativeDriver: Platform.OS !== 'web',
        });
      loop = Animated.loop(Animated.sequence([step(0.5), step(1)]));
      loop.start();
    });
    return () => {
      active = false;
      loop?.stop();
    };
  }, [opacity]);
  return (
    <Animated.View accessible accessibilityLabel="Cargando" style={{ opacity, gap: space.sm }}>
      {Array.from({ length: rows }, (_, i) => (
        <View key={i} style={[styles.bone, { height }]} />
      ))}
    </Animated.View>
  );
}

export function Empty({
  icon = 'calendar-outline',
  title,
  message,
  children,
}: {
  icon?: IconName;
  title: string;
  message?: string;
  children?: ReactNode;
}) {
  return (
    <View style={styles.empty}>
      <Ionicons name={icon} size={28} color={color.textMuted} />
      <Text variant="strong" style={styles.center}>
        {title}
      </Text>
      {message && (
        <Text tone="muted" style={styles.center}>
          {message}
        </Text>
      )}
      {children}
    </View>
  );
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  return (
    <Empty
      icon={isOffline(error) ? 'cloud-offline-outline' : 'alert-circle-outline'}
      title={isOffline(error) ? 'Sin conexión' : 'No se ha podido cargar'}
      message={errorMessage(error)}
    >
      <Button label="Reintentar" variant="secondary" onPress={onRetry} />
    </Empty>
  );
}

export function Notice({
  tone = 'info',
  children,
}: {
  tone?: 'info' | 'warning' | 'danger' | 'success';
  children: string;
}) {
  const icon: IconName =
    tone === 'success'
      ? 'checkmark-circle'
      : tone === 'info'
        ? 'information-circle'
        : 'alert-circle';
  return (
    <View
      style={[styles.notice, notices[tone]]}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
    >
      <Ionicons name={icon} size={20} color={fg[tone]} />
      <Text variant="small" style={{ flex: 1, color: fg[tone] }}>
        {children}
      </Text>
    </View>
  );
}

/** Carga, error o contenido. Con datos en caché y sin red, avisa y sigue mostrándolos. */
export function Query<T>({
  query,
  children,
  rows,
}: {
  query: UseQueryResult<T>;
  children: (data: T) => ReactNode;
  rows?: number;
}) {
  if (query.data === undefined) {
    return query.isError ? (
      <ErrorState error={query.error} onRetry={() => void query.refetch()} />
    ) : (
      <Skeleton rows={rows} />
    );
  }
  return (
    <>
      {isOffline(query.error) && (
        <Notice tone="warning">Sin conexión. Estás viendo los últimos datos guardados.</Notice>
      )}
      {children(query.data)}
    </>
  );
}

const fg = {
  info: color.info,
  warning: color.warning,
  danger: color.danger,
  success: color.onAccentSoft,
};
const notices = StyleSheet.create({
  info: { backgroundColor: color.infoSoft },
  warning: { backgroundColor: color.warningSoft },
  danger: { backgroundColor: color.dangerSoft },
  success: { backgroundColor: color.accentSoft },
});
const styles = StyleSheet.create({
  bone: { backgroundColor: color.surfaceMuted, borderRadius: radius.md },
  empty: {
    alignItems: 'center',
    gap: space.sm,
    paddingVertical: space.xl,
    paddingHorizontal: space.lg,
  },
  center: { textAlign: 'center' },
  notice: { flexDirection: 'row', gap: space.sm, padding: space.md, borderRadius: radius.md },
});
