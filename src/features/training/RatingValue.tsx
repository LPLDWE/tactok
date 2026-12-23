import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  withTiming,
} from 'react-native-reanimated';
import { colors, fonts } from '../../theme';

const LINE_HEIGHT = 24;
const SHOW_CHANGE_MS = 1500;

type RatingValueProps = {
  /** The rating before this puzzle. */
  rating: number;
  /** Null while this puzzle has not changed the rating. */
  change: number | null;
};

/** Rolls like a counter: old rating, then the change, then the new rating. */
export function RatingValue({ rating, change }: RatingValueProps) {
  const [isChangeSeen, setIsChangeSeen] = useState(false);

  useEffect(() => {
    if (change === null) return;
    const timer = setTimeout(() => setIsChangeSeen(true), SHOW_CHANGE_MS);
    return () => clearTimeout(timer);
  }, [change]);

  let line = 0;
  if (change !== null) line = isChangeSeen ? 2 : 1;

  const rollStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateY: withTiming(-line * LINE_HEIGHT, {
          duration: 350,
          easing: Easing.out(Easing.cubic),
        }),
      },
    ],
  }));

  const delta = change ?? 0;
  const changeColor = delta < 0 ? colors.error : colors.accent;
  return (
    <View style={styles.window}>
      <Animated.View style={rollStyle}>
        <Text style={styles.line}>{rating}</Text>
        <Text style={[styles.line, { color: changeColor }]}>
          {delta < 0 ? '−' : '+'}
          {Math.abs(delta)}
        </Text>
        <Text style={styles.line}>{rating + delta}</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  window: { height: LINE_HEIGHT, overflow: 'hidden' },
  line: {
    height: LINE_HEIGHT,
    color: colors.text,
    fontFamily: fonts.bold,
    fontSize: 17,
    lineHeight: LINE_HEIGHT,
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
  },
});
