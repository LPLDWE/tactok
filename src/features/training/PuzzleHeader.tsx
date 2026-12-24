import { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { DifficultyBars } from '../../components/DifficultyBars';
import { RatingCrown } from '../../components/RatingCrown';
import { StreakFlame } from '../../components/StreakFlame';
import { crownFor, difficultyOf, MAX_DIFFICULTY } from '../../lib/ranks';
import { colors, fonts } from '../../theme';
import { RatingValue } from './RatingValue';

type PuzzleHeaderProps = {
  /** Null for the player's own puzzles. */
  puzzleRating: number | null;
  /** The round changes with every new puzzle, so the number can roll again. */
  rating: { round: number; before: number; change: number | null };
  /** Days in a row. The flame is lit once it is above zero. */
  streak: number;
  onRatingPress: () => void;
  onStreakPress: () => void;
};

// The player's own numbers are on the outside, the puzzle is in the middle.
export function PuzzleHeader(props: PuzzleHeaderProps) {
  const { puzzleRating, rating, streak } = props;
  const { onRatingPress, onStreakPress } = props;
  const days = streak === 1 ? 'day' : 'days';
  const playerRating = rating.before + (rating.change ?? 0);
  const crown = crownFor(playerRating);
  return (
    <View style={styles.header}>
      <View style={[styles.side, styles.left]}>
        <Stat
          icon={<RatingCrown crown={crown} size={32} />}
          value={
            <RatingValue
              key={rating.round}
              rating={rating.before}
              change={rating.change}
            />
          }
          label={`Your rating: ${playerRating}, ${crown} crown`}
          hint="Shows all crowns"
          onPress={onRatingPress}
        />
      </View>
      <PuzzleInfo rating={puzzleRating} />
      <View style={[styles.side, styles.right]}>
        <Stat
          icon={<StreakFlame size={30} isLit={streak > 0} />}
          value={
            <Text style={[styles.value, streak === 0 && styles.valueMuted]}>
              {streak}
            </Text>
          }
          label={`Streak: ${streak} ${days}`}
          hint="Shows your longest streak"
          onPress={onStreakPress}
        />
      </View>
    </View>
  );
}

function PuzzleInfo({ rating }: { rating: number | null }) {
  if (rating === null) {
    return (
      <View style={styles.puzzle} accessible accessibilityRole="header">
        <Text style={styles.puzzleValue}>Your puzzle</Text>
        <Text style={styles.puzzleLabel}>Not rated</Text>
      </View>
    );
  }
  const difficulty = difficultyOf(rating);
  return (
    <View
      style={styles.puzzle}
      accessible
      accessibilityRole="header"
      accessibilityLabel={`Puzzle rating: ${rating}, difficulty ${difficulty} of ${MAX_DIFFICULTY}`}
    >
      <View style={styles.puzzleRating}>
        <Text style={styles.puzzleValue}>{rating}</Text>
        <DifficultyBars level={difficulty} />
      </View>
      <Text style={styles.puzzleLabel} numberOfLines={1}>
        Puzzle rating
      </Text>
    </View>
  );
}

type StatProps = {
  icon: ReactNode;
  value: ReactNode;
  label: string;
  /** What happens on a tap, for screen readers. */
  hint: string;
  onPress: () => void;
};

function Stat({ icon, value, label, hint, onPress }: StatProps) {
  return (
    <Pressable
      style={({ pressed }) => [styles.stat, pressed && styles.statPressed]}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityLiveRegion="polite"
      onPress={onPress}
    >
      {icon}
      {value}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingTop: 8,
    paddingBottom: 14,
  },
  // Both sides are equally wide, so the puzzle stays in the center.
  side: { flex: 1 },
  left: { alignItems: 'flex-start' },
  right: { alignItems: 'flex-end' },
  puzzle: { flexShrink: 1, alignItems: 'center' },
  puzzleRating: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  puzzleValue: {
    color: colors.text,
    fontFamily: fonts.bold,
    fontSize: 22,
    lineHeight: 26,
    fontVariant: ['tabular-nums'],
  },
  puzzleLabel: {
    color: colors.textMuted,
    fontFamily: fonts.medium,
    fontSize: 13,
    lineHeight: 18,
  },
  stat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 44,
    paddingLeft: 8,
    paddingRight: 14,
    borderRadius: 22,
    backgroundColor: colors.surface,
  },
  statPressed: { backgroundColor: colors.surfacePressed },
  value: {
    color: colors.text,
    fontFamily: fonts.bold,
    fontSize: 17,
    fontVariant: ['tabular-nums'],
  },
  valueMuted: { color: colors.textMuted },
});
