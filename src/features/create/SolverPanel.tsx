import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { TextButton } from '../../components/TextButton';
import { MAX_LENGTH } from '../../lib/suggest';
import { colors, fonts } from '../../theme';

const LENGTHS = [
  null,
  ...Array.from({ length: MAX_LENGTH }, (_, index) => index + 1),
];

type SolverPanelProps = {
  /** Null lets Stockfish decide. */
  length: number | null;
  isThinking: boolean;
  /** False at the start of the puzzle. */
  isFromHere: boolean;
  onLengthChange: (length: number | null) => void;
  /** Without a handler, there is nothing to look for. */
  onStart?: () => void;
  onStop: () => void;
};

/** Asks Stockfish for a solution, and for how many moves. */
export function SolverPanel(props: SolverPanelProps) {
  const { length, isThinking, isFromHere } = props;
  const { onLengthChange, onStart, onStop } = props;
  return (
    <View style={styles.panel}>
      <View style={styles.header}>
        <Text style={styles.title}>Your moves in the solution</Text>
        {isThinking && (
          <ActivityIndicator
            color={colors.accent}
            accessibilityLabel="Stockfish is looking for the solution"
          />
        )}
      </View>
      <View style={styles.lengths} accessibilityRole="radiogroup">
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
      {isThinking ? (
        <TextButton label="Stop" onPress={onStop} />
      ) : (
        <TextButton
          label={isFromHere ? 'Go on with Stockfish' : 'Solve with Stockfish'}
          onPress={onStart}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    gap: 10,
    marginTop: 6,
    padding: 12,
    borderRadius: 20,
    backgroundColor: colors.surface,
  },
  header: { flexDirection: 'row', gap: 10, paddingHorizontal: 6 },
  title: {
    flex: 1,
    color: colors.text,
    fontFamily: fonts.medium,
    fontSize: 16,
    lineHeight: 22,
  },
  lengths: { flexDirection: 'row' },
  length: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
  },
  auto: { flex: 1.6 },
  chosen: { backgroundColor: colors.selectedTool },
  label: {
    color: colors.textMuted,
    fontFamily: fonts.bold,
    fontSize: 16,
    fontVariant: ['tabular-nums'],
  },
  chosenLabel: { color: colors.text },
});
