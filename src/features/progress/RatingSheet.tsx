import { StyleSheet, Text } from 'react-native';
import { Sheet } from '../../components/Sheet';
import { StatList } from '../../components/StatList';
import type { Statistics } from '../../db/progress';
import { colors, fonts } from '../../theme';
import { CrownCarousel } from './CrownCarousel';

type RatingSheetProps = {
  isOpen: boolean;
  /** Can be newer than the statistics while a puzzle is being saved. */
  rating: number;
  statistics: Statistics;
  onClose: () => void;
};

/** All crowns to swipe through, and what the player has done so far. */
export function RatingSheet(props: RatingSheetProps) {
  const { isOpen, rating, statistics, onClose } = props;
  const highestRating = Math.max(statistics.highestRating, rating);
  return (
    <Sheet isOpen={isOpen} title="Your rating" onClose={onClose}>
      <Text style={styles.rating}>{rating}</Text>
      <CrownCarousel rating={rating} highestRating={highestRating} />
      <StatList
        stats={[
          { label: 'Puzzles solved', value: statistics.solved },
          { label: 'Solved first try', value: statistics.solvedFirstTry },
          { label: 'Highest rating', value: highestRating },
          { label: 'Cycles finished', value: statistics.cyclesFinished },
        ]}
      />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  rating: {
    paddingHorizontal: 20,
    color: colors.text,
    fontFamily: fonts.bold,
    fontSize: 56,
    lineHeight: 62,
    fontVariant: ['tabular-nums'],
  },
});
