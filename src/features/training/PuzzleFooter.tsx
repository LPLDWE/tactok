import {
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { Piece } from '../../components/Piece';
import { Side } from '../../lib/puzzle';
import { colors, fonts } from '../../theme';
import { PuzzleStatus } from './usePuzzle';

type PuzzleFooterProps = {
  playerSide: Side;
  status: PuzzleStatus;
  hint: string | null;
  onContinue?: () => void;
};

export function PuzzleFooter(props: PuzzleFooterProps) {
  const { playerSide, status, hint, onContinue } = props;
  const isTall = useWindowDimensions().height >= 740;
  const side = playerSide === 'white' ? 'White' : 'Black';

  const messages = {
    ready: { title: `${side} to play`, text: 'Tap the board to start.' },
    opponent: { title: `${side} to play`, text: 'Watch the opponent’s move.' },
    yourTurn: { title: `${side} to play`, text: 'Find the best moves.' },
    tip: { title: `${side} to play`, text: 'Move the marked piece.' },
    wrong: {
      title: 'Not the best move',
      text: 'Try again or see the solution.',
    },
    review: { title: 'Earlier position', text: 'Go forward to keep playing.' },
    solution: { title: 'Solution', text: 'The best moves, step by step.' },
    solved: {
      title: 'Solved',
      text: null,
    },
  };
  const titleColors = {
    ready: colors.text,
    opponent: colors.text,
    yourTurn: colors.text,
    tip: colors.text,
    wrong: colors.error,
    review: colors.text,
    solution: colors.text,
    solved: colors.accent,
  };
  const { title, text } = messages[status];

  return (
    <View style={styles.footer} accessibilityLiveRegion="polite">
      {isTall && (
        <Piece type={playerSide === 'white' ? 'wK' : 'bK'} size={76} />
      )}
      <Text style={[styles.title, { color: titleColors[status] }]}>
        {title}
      </Text>
      {text && <Text style={styles.text}>{text}</Text>}
      {hint && <Text style={styles.hint}>{hint}</Text>}
      {onContinue && (
        <Pressable
          accessibilityRole="button"
          onPress={onContinue}
          style={({ pressed }) => [styles.button, pressed && styles.pressed]}
        >
          <Text style={styles.buttonLabel}>Continue</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  footer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  title: {
    fontFamily: fonts.bold,
    fontSize: 26,
    lineHeight: 34,
    textAlign: 'center',
  },
  hint: {
    marginTop: 6,
    color: colors.textMuted,
    fontFamily: fonts.medium,
    fontSize: 15,
    lineHeight: 20,
  },
  button: {
    marginTop: 12,
    paddingVertical: 12,
    paddingHorizontal: 28,
    borderRadius: 24,
    backgroundColor: colors.surface,
  },
  pressed: { backgroundColor: colors.surfacePressed },
  buttonLabel: { color: colors.accent, fontFamily: fonts.bold, fontSize: 18 },
  text: {
    color: colors.text,
    fontFamily: fonts.medium,
    fontSize: 18,
    lineHeight: 26,
    textAlign: 'center',
  },
});
