import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Sheet } from '../../components/Sheet';
import type { Side } from '../../lib/puzzle';
import { MAX_LENGTH } from '../../lib/suggest';
import { colors, fonts } from '../../theme';

const LENGTHS = Array.from({ length: MAX_LENGTH }, (_, index) => index + 1);

type SolverSheetProps = {
  isOpen: boolean;
  /** The side that has to find the moves. */
  player: Side;
  /** The move that Stockfish goes on after, or null at the start. */
  lastMove: string | null;
  onClose: () => void;
  /** Null lets Stockfish decide how many moves there are. */
  onStart: (length: number | null) => void;
};

/** How far Stockfish should look. Every choice starts it at once. */
export function SolverSheet(props: SolverSheetProps) {
  const { isOpen, player, lastMove, onClose, onStart } = props;
  const side = player === 'white' ? 'White' : 'Black';

  function start(length: number | null) {
    onClose();
    onStart(length);
  }

  return (
    <Sheet isOpen={isOpen} title="Solve with Stockfish" onClose={onClose}>
      <View style={styles.content}>
        <Text style={styles.text}>
          {lastMove
            ? `Goes on after ${lastMove}. ${side} has to find the moves.`
            : `${side} is to move and has to find the solution.`}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Auto, Stockfish decides where the solution ends"
          onPress={() => start(null)}
          style={({ pressed }) => [styles.auto, pressed && styles.pressed]}
        >
          <Text style={styles.autoLabel}>Auto</Text>
        </Pressable>
        <Text style={styles.text}>Or choose how many moves to find:</Text>
        <View style={styles.lengths}>
          {LENGTHS.map((length) => (
            <Pressable
              key={length}
              accessibilityRole="button"
              accessibilityLabel={`${length} ${length === 1 ? 'move' : 'moves'}`}
              onPress={() => start(length)}
              style={({ pressed }) => [
                styles.length,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.lengthLabel}>{length}</Text>
            </Pressable>
          ))}
        </View>
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  content: { gap: 14, paddingTop: 4, paddingHorizontal: 20 },
  text: {
    color: colors.textMuted,
    fontFamily: fonts.medium,
    fontSize: 16,
    lineHeight: 23,
  },
  auto: {
    minHeight: 60,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
    borderRadius: 30,
    backgroundColor: colors.accent,
  },
  autoLabel: {
    color: colors.background,
    fontFamily: fonts.bold,
    fontSize: 21,
    lineHeight: 28,
  },
  lengths: { flexDirection: 'row', gap: 6 },
  length: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 24,
    backgroundColor: colors.surfacePressed,
  },
  lengthLabel: {
    color: colors.text,
    fontFamily: fonts.bold,
    fontSize: 18,
    fontVariant: ['tabular-nums'],
  },
  pressed: { opacity: 0.7 },
});
