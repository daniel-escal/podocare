import { use, useState, type ComponentRef, type ReactNode, type Ref } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LargeText } from './Text';
import { color, space } from './theme';
import { Wave, WAVE } from './Wave';

interface Props {
  children: ReactNode;
  /** Acción principal fija al pie. */
  footer?: ReactNode;
  onRefresh?: () => Promise<unknown>;
  /** Pantallas sin cabecera de navegación: deja hueco para la barra de estado. */
  safeTop?: boolean;
  /** Pantallas sin barra de pestañas: deja hueco para el indicador de inicio. */
  safeBottom?: boolean;
  scrollRef?: Ref<ComponentRef<typeof ScrollView>>;
}

export function Screen({ children, footer, onRefresh, safeTop, safeBottom, scrollRef }: Props) {
  const insets = useSafeAreaInsets();
  const wave = use(LargeText) && safeTop;
  const [refreshing, setRefreshing] = useState(false);
  const bottom = safeBottom ? insets.bottom : 0;
  const refresh = async () => {
    setRefreshing(true);
    await onRefresh?.();
    setRefreshing(false);
  };
  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        ref={scrollRef}
        style={styles.root}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: (safeTop ? insets.top : 0) + (wave ? WAVE + space.sm : space.lg),
            paddingBottom: (footer ? 0 : bottom) + space.xxl,
          },
        ]}
        refreshControl={
          onRefresh && (
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void refresh()}
              tintColor={color.primary}
            />
          )
        }
      >
        {wave && <Wave />}
        {children}
      </ScrollView>
      {footer && (
        <View style={[styles.footer, { paddingBottom: bottom + space.md }]}>{footer}</View>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.background },
  content: {
    paddingHorizontal: space.lg,
    gap: space.xl,
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
  },
  footer: {
    paddingHorizontal: space.lg,
    paddingTop: space.md,
    gap: space.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: color.border,
    backgroundColor: color.background,
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
  },
});
