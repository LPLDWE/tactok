import { startTransition, useEffect, useRef, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import {
  Easing,
  useAnimatedReaction,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import type { PlayerProgress } from '../../db/progress';
import type { Attempt, TrainingPuzzle } from '../../db/training';
import { PuzzleResult, ratingChange } from '../../lib/elo';
import { Crown, crownFor } from '../../lib/ranks';
import { AddButton } from '../create/AddButton';
import { RatingSheet } from '../progress/RatingSheet';
import { StreakSheet } from '../progress/StreakSheet';
import { CrownCelebration } from './CrownCelebration';
import { PuzzleHeader } from './PuzzleHeader';
import { pageDistance, PuzzlePage } from './PuzzlePage';

const ease = { duration: 320, easing: Easing.out(Easing.cubic) };
// Leaves time to see the last move.
const FINISH_DELAY_MS = 900;

type PuzzleScreenProps = {
  /** At least one. Only read once, at the start. */
  puzzles: TrainingPuzzle[];
  startRating: number;
  /** Read again after every puzzle. */
  progress: PlayerProgress;
  /** Called at the end of every puzzle. */
  onAttempt: (attempt: Attempt) => void;
  /** Called from the last puzzle, once all are finished. */
  onContinue: () => void;
  onSettings: () => void;
  /** The button for new puzzles is only there while nothing is played. */
  onAdd: () => void;
};

/** Swipe sideways between puzzles, tap one to play it, then swipe on. */
export function PuzzleScreen(props: PuzzleScreenProps) {
  const { puzzles, startRating, progress } = props;
  const { onAttempt, onContinue, onSettings, onAdd } = props;
  const { width, height } = useWindowDimensions();
  const { bottom } = useSafeAreaInsets();
  // Every puzzle has a slot in the row. When one is removed, the puzzles on its far
  // side move up, so the one in the center keeps its slot and nothing jumps.
  const [row, setRow] = useState({ puzzles, firstSlot: 0 });
  const [currentSlot, setCurrentSlot] = useState(0);
  // Where the last swipe ended. New boards load around it, not mid-swipe.
  const [settledSlot, setSettledSlot] = useState(0);
  const [loadedIds, setLoadedIds] = useState<string[]>([]);
  const [finishedIds, setFinishedIds] = useState<string[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  // A new round resets the rolling number.
  const [rating, setRating] = useState<{
    round: number;
    before: number;
    change: number | null;
  }>({ round: 0, before: startRating, change: null });
  const [reachedCrown, setReachedCrown] = useState<{
    crown: Crown;
    rating: number;
  } | null>(null);
  const [openSheet, setOpenSheet] = useState<'rating' | 'streak' | null>(null);
  // The last move is rated and finished at once, before the state is updated.
  const changeToSave = useRef(0);

  const position = useSharedValue(0);
  const dragStart = useSharedValue(0);
  const focus = useSharedValue(0);
  const isAllFinished = row.puzzles.every((puzzle) =>
    finishedIds.includes(puzzle.id),
  );
  const { firstSlot } = row;
  const lastSlot = firstSlot + row.puzzles.length - 1;
  const currentPuzzle = row.puzzles[currentSlot - firstSlot];

  // Full width on phones, smaller on tablets. A multiple of 8 keeps squares sharp.
  const boardWidth = Math.floor(Math.min(width, height * 0.5) / 8) * 8;

  // The header changes as soon as the next puzzle is closer to the center.
  useAnimatedReaction(
    () => Math.min(Math.max(Math.round(position.get()), firstSlot), lastSlot),
    (current, previous) => {
      if (previous !== null && current !== previous) {
        scheduleOnRN(setCurrentSlot, current);
      }
    },
  );

  // A board is expensive, so they load one by one, starting in the center. A
  // transition does not block a new swipe while the board renders.
  useEffect(() => {
    const nearIds = [settledSlot, settledSlot + 1, settledSlot - 1]
      .map((slot) => row.puzzles[slot - row.firstSlot]?.id)
      .filter((id) => id !== undefined);
    const nextId = nearIds.find((id) => !loadedIds.includes(id));
    if (nextId === undefined) return;
    startTransition(() =>
      setLoadedIds([...loadedIds.filter((id) => nearIds.includes(id)), nextId]),
    );
  }, [settledSlot, row, loadedIds]);

  /** Finished puzzles do not come back before the next cycle. */
  function removeFinished(centerSlot: number) {
    setRow((current) => {
      const stays = (puzzle: TrainingPuzzle, index: number) =>
        current.firstSlot + index === centerSlot ||
        !finishedIds.includes(puzzle.id);
      const centerIndex = centerSlot - current.firstSlot;
      const removedBefore = current.puzzles.filter(
        (puzzle, index) => index < centerIndex && !stays(puzzle, index),
      ).length;
      return {
        puzzles: current.puzzles.filter(stays),
        firstSlot: current.firstSlot + removedBefore,
      };
    });
  }

  const swipe = usePanGesture({
    enabled: !isPlaying,
    minDistance: 10,
    maxPointers: 1,
    onActivate: () => {
      'worklet';
      dragStart.set(position.get());
    },
    onUpdate: (event) => {
      'worklet';
      const distance = pageDistance(focus.get(), boardWidth, width);
      const next = dragStart.get() - event.translationX / distance;
      const inside = Math.min(Math.max(next, firstSlot), lastSlot);
      // Pulling past the first or last puzzle feels heavier.
      position.set(inside + (next - inside) * 0.25);
    },
    onDeactivate: (event) => {
      'worklet';
      const distance = pageDistance(focus.get(), boardWidth, width);
      const from = Math.round(dragStart.get());
      const target = Math.round(
        position.get() - (event.velocityX * 0.15) / distance,
      );
      // One puzzle per swipe.
      const next = Math.min(Math.max(target, from - 1), from + 1);
      const slot = Math.min(Math.max(next, firstSlot), lastSlot);
      position.set(
        withTiming(slot, ease, (isDone) => {
          if (!isDone) return;
          scheduleOnRN(removeFinished, slot);
          scheduleOnRN(setSettledSlot, slot);
        }),
      );
    },
  });

  function handleStart(slot: number) {
    changeToSave.current = 0;
    setIsPlaying(true);
    removeFinished(slot);
    setRating(({ round, before, change }) => ({
      round: round + 1,
      before: before + (change ?? 0),
      change: null,
    }));
    position.set(withTiming(slot, ease));
    focus.set(
      withTiming(1, ease, (isDone) => {
        // The tap may have stopped a swipe before it settled.
        if (isDone) scheduleOnRN(setSettledSlot, slot);
      }),
    );
  }

  function handleRated(puzzle: TrainingPuzzle, result: PuzzleResult) {
    // Without a rating there is nothing to compare with.
    if (puzzle.rating === null) return;
    // Every puzzle changes the rating only once, not again in later cycles.
    if (puzzle.wasPlayed || finishedIds.includes(puzzle.id)) return;
    const change = ratingChange(rating.before, puzzle.rating, result);
    changeToSave.current = change;
    setRating({ ...rating, change });
  }

  function handleFinish(puzzle: TrainingPuzzle, isSolved: boolean) {
    setIsPlaying(false);
    focus.set(withDelay(FINISH_DELAY_MS, withTiming(0, ease)));
    if (finishedIds.includes(puzzle.id)) return;
    setFinishedIds([...finishedIds, puzzle.id]);
    onAttempt({
      puzzleId: puzzle.id,
      finishedAt: new Date(),
      isSolved,
      ratingChange: changeToSave.current,
    });
    celebrateNewCrown(rating.before, rating.before + changeToSave.current);
  }

  function celebrateNewCrown(before: number, after: number) {
    const crown = crownFor(after);
    if (after <= before || crown === crownFor(before)) return;
    setTimeout(
      () => setReachedCrown({ crown, rating: after }),
      FINISH_DELAY_MS,
    );
  }

  return (
    <View style={[styles.screen, { paddingBottom: bottom }]}>
      <PuzzleHeader
        puzzleRating={currentPuzzle.rating}
        rating={rating}
        streak={progress.streak.current}
        onRatingPress={() => setOpenSheet('rating')}
        onStreakPress={() => setOpenSheet('streak')}
      />
      <GestureDetector gesture={swipe}>
        <View style={styles.pages}>
          {row.puzzles.map((puzzle, index) => {
            // Two pages on each side, so that fast swipes do not run into a gap.
            // Loaded boards stay until the swipe has settled, because removing
            // them takes time too.
            const slot = firstSlot + index;
            const isLoaded = loadedIds.includes(puzzle.id);
            if (Math.abs(slot - currentSlot) > 2 && !isLoaded) return null;
            return (
              <PuzzlePage
                key={puzzle.id}
                puzzle={puzzle}
                slot={slot}
                isCurrent={slot === currentSlot}
                isBoardLoaded={isLoaded}
                hasPrevious={index > 0}
                hasNext={index < row.puzzles.length - 1}
                boardWidth={boardWidth}
                screenWidth={width}
                position={position}
                focus={focus}
                onStart={() => handleStart(slot)}
                onSettings={onSettings}
                onRated={(result) => handleRated(puzzle, result)}
                onContinue={isAllFinished ? onContinue : undefined}
                onFinish={(isSolved) => handleFinish(puzzle, isSolved)}
              />
            );
          })}
        </View>
      </GestureDetector>
      {!isPlaying && <AddButton onPress={onAdd} />}
      <RatingSheet
        isOpen={openSheet === 'rating'}
        rating={rating.before + (rating.change ?? 0)}
        statistics={progress.statistics}
        onClose={() => setOpenSheet(null)}
      />
      <StreakSheet
        isOpen={openSheet === 'streak'}
        streak={progress.streak}
        onClose={() => setOpenSheet(null)}
      />
      <CrownCelebration
        // Waits for an open sheet, because iOS shows only one modal at a time.
        reached={openSheet ? null : reachedCrown}
        onClose={() => setReachedCrown(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  pages: { flex: 1, overflow: 'hidden' },
});
