import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  withTiming,
} from 'react-native-reanimated';
import { Side } from '../../lib/puzzle';
import { colors } from '../../theme';

type EvaluationBarProps = {
  /** White's chance to win, from 0 to 1. */
  chance: number;
  /** The side on the left, the same as at the bottom of the board. */
  side: Side;
  width: number;
};

/** Shows who is better: the longer part belongs to the better side. */
export function EvaluationBar({ chance, side, width }: EvaluationBarProps) {
  const isWhite = side === 'white';
  const share = isWhite ? chance : 1 - chance;
  const shareStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateX: withTiming((share - 1) * width, {
          duration: 300,
          easing: Easing.out(Easing.cubic),
        }),
      },
    ],
  }));
  const own = isWhite ? colors.evaluationWhite : colors.evaluationBlack;
  const other = isWhite ? colors.evaluationBlack : colors.evaluationWhite;
  return (
    <View style={[styles.bar, { width, backgroundColor: other }]} aria-hidden>
      <Animated.View
        style={[styles.share, { backgroundColor: own }, shareStyle]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { height: 10, overflow: 'hidden' },
  share: { flex: 1 },
});
