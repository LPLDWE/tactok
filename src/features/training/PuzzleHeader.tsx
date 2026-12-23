import { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { RatingCrown } from '../../components/RatingCrown';
import { StreakFlame } from '../../components/StreakFlame';
import { colors, fonts } from '../../theme';
import { RatingValue } from './RatingValue';

type PuzzleHeaderProps = {
  puzzleId: string;
  puzzleRating: number;
  /** The round changes with every new puzzle, so the number can roll again. */
  rating: { round: number; before: number; change: number | null };
  /** Days in a row. The flame is lit once it is above zero. */
  streak: number;
};

// The player's own numbers are on the outside, the puzzle is in the middle.
export function PuzzleHeader(props: PuzzleHeaderProps) {
  const { puzzleId, puzzleRating, rating, streak } = props;
  const days = streak === 1 ? 'day' : 'days';
  return (
    <View style={styles.header}>
      <View style={[styles.side, styles.left]}>
        <Stat
          icon={<RatingCrown size={28} />}
          value={
            <RatingValue
              key={rating.round}
              rating={rating.before}
              change={rating.change}
            />
          }
          label={`Your rating: ${rating.before + (rating.change ?? 0)}`}
        />
      </View>
      <View style={styles.puzzle}>
        <Text style={styles.title} numberOfLines={1} accessibilityRole="header">
          Tactic #{puzzleId}
        </Text>
        <Text style={styles.puzzleRating} numberOfLines={1}>
          Puzzle rating {puzzleRating}
        </Text>
      </View>
      <View style={[styles.side, styles.right]}>
        <Stat
          icon={<StreakFlame size={30} isLit={streak > 0} />}
          value={
            <Text style={[styles.value, streak === 0 && styles.valueMuted]}>
              {streak}
            </Text>
          }
          label={`Streak: ${streak} ${days}`}
        />
      </View>
    </View>
  );
}

type StatProps = {
  icon: ReactNode;
  value: ReactNode;
  label: string;
};

function Stat({ icon, value, label }: StatProps) {
  return (
    <View
      style={styles.stat}
      accessible
      accessibilityLabel={label}
      accessibilityLiveRegion="polite"
    >
      {icon}
      {value}
    </View>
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
  title: {
    color: colors.text,
    fontFamily: fonts.bold,
    fontSize: 18,
    lineHeight: 24,
  },
  puzzleRating: {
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
  value: {
    color: colors.text,
    fontFamily: fonts.bold,
    fontSize: 17,
    fontVariant: ['tabular-nums'],
  },
  valueMuted: { color: colors.textMuted },
});
