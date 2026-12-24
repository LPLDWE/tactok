import { Sheet } from '../../components/Sheet';
import { StatList } from '../../components/StatList';
import type { Statistics } from '../../db/progress';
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
    <Sheet isOpen={isOpen} title={`Your rating: ${rating}`} onClose={onClose}>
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
