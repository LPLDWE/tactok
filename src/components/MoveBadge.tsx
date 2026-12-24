import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { StyleSheet } from 'react-native';
import Animated, { FadeOut, ZoomIn } from 'react-native-reanimated';
import { Side } from '../lib/puzzle';
import { colors } from '../theme';

type MoveBadgeProps = {
  square: string;
  isCorrect: boolean;
  orientation: Side;
  boardWidth: number;
};

/** A check mark or a cross on the top right corner of a square. */
export function MoveBadge(props: MoveBadgeProps) {
  const { square, isCorrect, orientation, boardWidth } = props;
  const squareWidth = boardWidth / 8;
  const size = Math.round(squareWidth * 0.6);

  const file = square.charCodeAt(0) - 'a'.charCodeAt(0);
  const rank = Number(square[1]) - 1;
  const column = orientation === 'white' ? file : 7 - file;
  const row = orientation === 'white' ? 7 - rank : rank;
  // Centered on the corner, but never over the edge of the board.
  const left = Math.min(
    (column + 1) * squareWidth - size / 2,
    boardWidth - size,
  );
  const top = Math.max(row * squareWidth - size / 2, 0);

  return (
    <Animated.View
      entering={ZoomIn.duration(200)}
      exiting={FadeOut.duration(150)}
      pointerEvents="none"
      style={[
        styles.badge,
        {
          left,
          top,
          width: size,
          height: size,
          backgroundColor: isCorrect ? colors.moveCorrect : colors.moveWrong,
        },
      ]}
    >
      <MaterialIcons
        name={isCorrect ? 'check' : 'close'}
        size={size * 0.7}
        color={colors.onMoveBadge}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  badge: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
    borderWidth: 2,
    borderColor: colors.onMoveBadge,
  },
});
