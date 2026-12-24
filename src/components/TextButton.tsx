import { Pressable, StyleSheet, Text } from 'react-native';
import { colors, fonts } from '../theme';

type TextButtonProps = {
  label: string;
  /** Says more than the label, for screen readers. */
  description?: string;
  /** Without a handler the button is disabled. */
  onPress?: () => void;
};

export function TextButton({ label, description, onPress }: TextButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={description ?? label}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        pressed && styles.pressed,
        !onPress && styles.disabled,
      ]}
    >
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 48,
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 24,
    borderRadius: 24,
    backgroundColor: colors.surfacePressed,
  },
  pressed: { opacity: 0.7 },
  disabled: { opacity: 0.5 },
  label: {
    color: colors.accent,
    fontFamily: fonts.bold,
    fontSize: 17,
    textAlign: 'center',
  },
});
