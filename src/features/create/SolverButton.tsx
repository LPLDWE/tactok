import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { IconButton } from '../../components/IconButton';
import { colors } from '../../theme';

type SolverButtonProps = {
  isThinking: boolean;
  /** Without a handler, there is nothing to look for. */
  onOpen?: () => void;
  onStop: () => void;
};

/** Stockfish next to the controls: opens its sheet, or stops it. */
export function SolverButton(props: SolverButtonProps) {
  const { isThinking, onOpen, onStop } = props;
  if (!isThinking) {
    return (
      <IconButton
        icon="memory"
        color={colors.accent}
        label="Solve with Stockfish"
        onPress={onOpen}
      />
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Stop Stockfish"
      onPress={onStop}
      style={({ pressed }) => [styles.stop, pressed && styles.pressed]}
    >
      <ActivityIndicator size="large" color={colors.accent} />
      <View style={styles.stopIcon}>
        <MaterialIcons name="stop" size={18} color={colors.accent} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  stop: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stopIcon: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { backgroundColor: colors.surfacePressed },
});
