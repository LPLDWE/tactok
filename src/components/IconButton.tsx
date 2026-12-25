import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { ComponentProps } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { colors } from '../theme';

type IconButtonProps = {
  icon: ComponentProps<typeof MaterialIcons>['name'];
  color: string;
  label: string;
  isActive?: boolean;
  /** Without a handler the button is disabled. */
  onPress?: () => void;
};

export function IconButton(props: IconButtonProps) {
  const { icon, color, label, isActive = false, onPress } = props;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: isActive, disabled: !onPress }}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        (pressed || isActive) && styles.highlighted,
        !onPress && styles.disabled,
      ]}
    >
      <MaterialIcons name={icon} size={30} color={color} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    // Gives way on narrow screens, where a bar is full.
    flexShrink: 1,
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  highlighted: { backgroundColor: colors.surfacePressed },
  disabled: { opacity: 0.35 },
});
