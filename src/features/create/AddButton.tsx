import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Pressable, StyleSheet } from 'react-native';
import Animated, { ZoomIn, ZoomOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../theme';

/** Floats above the bottom right corner and opens the form for a new puzzle. */
export function AddButton({ onPress }: { onPress: () => void }) {
  const { bottom } = useSafeAreaInsets();
  return (
    <Animated.View
      entering={ZoomIn.duration(160)}
      exiting={ZoomOut.duration(120)}
      style={[styles.place, { bottom: bottom + 20 }]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Add a puzzle"
        onPress={onPress}
        style={({ pressed }) => [styles.button, pressed && styles.pressed]}
      >
        <MaterialIcons name="add" size={30} color={colors.onAccent} />
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  place: { position: 'absolute', right: 20 },
  button: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accent,
  },
  pressed: { backgroundColor: colors.accentPressed },
});
