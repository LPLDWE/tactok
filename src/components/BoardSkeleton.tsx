import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  FadeOut,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { colors } from '../theme';

// One path instead of 64 views, so it costs almost nothing to show.
const DARK_SQUARES = Array.from({ length: 64 }, (_, index) => ({
  x: index % 8,
  y: Math.floor(index / 8),
}))
  .filter(({ x, y }) => (x + y) % 2 === 1)
  .map(({ x, y }) => `M${x} ${y}h1v1h-1z`)
  .join('');

// Boards that load faster than this never start to pulse.
const PULSE_DELAY_MS = 150;

/** An empty board that pulses, and fades out once the real one is below it. */
export function BoardSkeleton({ width }: { width: number }) {
  const shade = useSharedValue(0);

  useEffect(() => {
    // Stays still if the device is set to reduce motion.
    shade.set(
      withDelay(
        PULSE_DELAY_MS,
        withRepeat(
          withTiming(0.35, {
            duration: 700,
            easing: Easing.inOut(Easing.quad),
          }),
          -1,
          true,
        ),
      ),
    );
  }, [shade]);

  const shadeStyle = useAnimatedStyle(() => ({ opacity: shade.get() }));

  return (
    <Animated.View
      style={styles.skeleton}
      exiting={FadeOut.duration(200)}
      pointerEvents="none"
    >
      <View
        style={styles.fill}
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel="Loading chessboard"
      >
        <Svg width={width} height={width} viewBox="0 0 8 8">
          <Path d={DARK_SQUARES} fill={colors.squareDark} />
        </Svg>
        <Animated.View style={[styles.shade, shadeStyle]} />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  skeleton: { ...StyleSheet.absoluteFill },
  fill: { flex: 1, backgroundColor: colors.squareLight },
  shade: { ...StyleSheet.absoluteFill, backgroundColor: colors.background },
});
