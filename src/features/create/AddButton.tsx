import { Pressable, StyleSheet } from 'react-native';
import Animated, { ZoomIn, ZoomOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TacticCamera } from '../../components/TacticCamera';
import { colors } from '../../theme';

/** Floats above the bottom right corner and opens the form for a new puzzle. */
export function AddButton({ onPress }: { onPress: () => void }) {
  const { bottom } = useSafeAreaInsets();
  return (
    <Animated.View
      entering={ZoomIn.duration(160)}
      exiting={ZoomOut.duration(120)}
      style={[styles.place, { bottom: bottom + 16 }]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Add a puzzle"
        onPress={onPress}
        style={({ pressed }) => [styles.button, pressed && styles.pressed]}
      >
        <TacticCamera size={46} />
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  place: { position: 'absolute', right: 16 },
  button: {
    width: 66,
    height: 66,
    borderRadius: 33,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  pressed: { backgroundColor: colors.surfacePressed },
});
