import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, StyleSheet, View } from 'react-native';
import { Button } from './Button';
import { Notice } from './States';
import { Text } from './Text';
import { color, radius, space } from './theme';

interface Props {
  visible: boolean;
  title: string;
  message?: string;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  busy?: boolean;
  error?: string | null;
  onConfirm: () => void;
  onCancel: () => void;
  children?: ReactNode;
}

/** Sustituye a Alert.alert, que no hace nada en web. */
export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel,
  cancelLabel = 'Volver',
  destructive,
  busy,
  error,
  onConfirm,
  onCancel,
  children,
}: Props) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.backdrop}
      >
        <View style={styles.card} accessibilityViewIsModal>
          <Text variant="heading">{title}</Text>
          {!!message && <Text tone="muted">{message}</Text>}
          {children}
          {error && <Notice tone="danger">{error}</Notice>}
          <Button
            label={confirmLabel}
            variant={destructive ? 'danger' : 'primary'}
            busy={busy}
            onPress={onConfirm}
          />
          <Button label={cancelLabel} variant="link" disabled={busy} onPress={onCancel} />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(20,40,45,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: space.lg,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: color.surface,
    borderRadius: radius.lg,
    padding: space.xl,
    gap: space.md,
  },
});
