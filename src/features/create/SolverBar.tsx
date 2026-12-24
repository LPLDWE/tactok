import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { IconButton } from '../../components/IconButton';
import { MAX_LENGTH } from '../../lib/suggest';
import { colors, fonts } from '../../theme';

const LENGTHS = [
  null,
  ...Array.from({ length: MAX_LENGTH }, (_, index) => index + 1),
];

type SolverBarProps = {
  /** Null lets Stockfish decide. */
  length: number | null;
  isThinking: boolean;
  onLengthChange: (length: number | null) => void;
  /** Without a handler, there is nothing to look for. */
  onStart?: () => void;
  onStop: () => void;
};

/** Stockfish in one row: start or stop it, and for how many moves. */
export function SolverBar(props: SolverBarProps) {
  const { length, isThinking, onLengthChange, onStart, onStop } = props;
  return (
    <View style={styles.bar}>
      {isThinking ? (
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
      ) : (
        <IconButton
          icon="memory"
          color={colors.accent}
          label="Solve from here with Stockfish"
          onPress={onStart}
        />
      )}
      <View
        style={styles.lengths}
        accessibilityRole="radiogroup"
        accessibilityLabel="Your moves in the solution"
      >
        {LENGTHS.map((option) => {
          const isChosen = option === length;
          const label = `Up to ${option} ${option === 1 ? 'move' : 'moves'}`;
          return (
            <Pressable
              key={option}
              accessibilityRole="radio"
              accessibilityLabel={option ? label : 'Up to the brilliant move'}
              accessibilityState={{ checked: isChosen }}
              onPress={() => onLengthChange(option)}
              style={({ pressed }) => [
                styles.length,
                option === null && styles.auto,
                (pressed || isChosen) && styles.chosen,
              ]}
            >
              <Text style={[styles.label, isChosen && styles.chosenLabel]}>
                {option ?? 'Auto'}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    padding: 4,
    borderRadius: 28,
    backgroundColor: colors.surface,
  },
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
  lengths: { flex: 1, flexDirection: 'row' },
  length: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 24,
  },
  auto: { flex: 1.8 },
  chosen: { backgroundColor: colors.selectedTool },
  label: {
    color: colors.textMuted,
    fontFamily: fonts.bold,
    fontSize: 16,
    fontVariant: ['tabular-nums'],
  },
  chosenLabel: { color: colors.text },
});
