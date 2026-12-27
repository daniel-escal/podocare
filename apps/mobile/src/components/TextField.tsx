import { Ionicons } from '@expo/vector-icons';
import { use, useState, type ComponentRef, type Ref } from 'react';
import { useController, type Control, type FieldPath, type FieldValues } from 'react-hook-form';
import { Pressable, StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { LargeText, Text } from './Text';
import { color, font, radius, space, TOUCH } from './theme';

type InputProps = TextInputProps & {
  label: string;
  error?: string;
  hint?: string;
  ref?: Ref<ComponentRef<typeof TextInput>>;
};

export function Input({ label, error, hint, secureTextEntry, style, ref, ...props }: InputProps) {
  const large = use(LargeText);
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(false);
  return (
    <View style={styles.field}>
      <Text variant="small" style={styles.label}>
        {label}
      </Text>
      <View style={[styles.box, focused && styles.focused, !!error && styles.invalid]}>
        <TextInput
          ref={ref}
          accessibilityLabel={label}
          accessibilityHint={error ?? hint}
          placeholderTextColor={color.textMuted}
          secureTextEntry={secureTextEntry && !visible}
          {...props}
          onFocus={() => setFocused(true)}
          onBlur={(e) => {
            setFocused(false);
            props.onBlur?.(e);
          }}
          style={[styles.input, large && styles.large, props.multiline && styles.multiline, style]}
        />
        {secureTextEntry && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            onPress={() => setVisible((v) => !v)}
            style={styles.eye}
          >
            <Ionicons
              name={visible ? 'eye-off-outline' : 'eye-outline'}
              size={20}
              color={color.textMuted}
            />
          </Pressable>
        )}
      </View>
      {error ? (
        <Text variant="small" tone="danger" accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : (
        hint && (
          <Text variant="small" tone="muted">
            {hint}
          </Text>
        )
      )}
    </View>
  );
}

export function FormInput<In extends FieldValues, Out>({
  control,
  name,
  ...props
}: Omit<InputProps, 'value' | 'onChangeText'> & {
  control: Control<In, unknown, Out>;
  name: FieldPath<In>;
}) {
  const {
    field: { ref, value, onChange, onBlur },
    fieldState,
  } = useController({ control, name });
  return (
    <Input
      {...props}
      ref={ref}
      value={typeof value === 'string' ? value : ''}
      onChangeText={onChange}
      onBlur={onBlur}
      error={fieldState.error?.message}
    />
  );
}

const styles = StyleSheet.create({
  field: { gap: space.xs },
  label: { fontFamily: font.semibold },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: color.surface,
    borderWidth: 1,
    borderColor: color.borderStrong,
    borderRadius: radius.md,
  },
  focused: { borderColor: color.primary, borderWidth: 2 },
  invalid: { borderColor: color.danger },
  input: {
    flex: 1,
    minHeight: TOUCH + 4,
    paddingHorizontal: space.md,
    fontFamily: font.regular,
    fontSize: 16,
    color: color.text,
    outlineWidth: 0,
  },
  large: { fontSize: 18, minHeight: TOUCH + 8 },
  multiline: { minHeight: 88, paddingVertical: space.md, textAlignVertical: 'top' },
  eye: { width: TOUCH, height: TOUCH, alignItems: 'center', justifyContent: 'center' },
});
