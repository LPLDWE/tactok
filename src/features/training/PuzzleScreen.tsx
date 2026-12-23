import { useState } from 'react';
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
import { PuzzleResult, ratingChange, START_RATING } from '../../lib/elo';
import { Puzzle } from '../../lib/puzzle';
import { PuzzleHeader } from './PuzzleHeader';
import { pageDistance, PuzzlePage } from './PuzzlePage';

const ease = { duration: 320, easing: Easing.out(Easing.cubic) };
// Leaves time to see the last move before the board gets small again.
const SHRINK_DELAY_MS = 900;

/** Swipe sideways between puzzles, tap one to play it, then swipe on. */
export function PuzzleScreen({ puzzles }: { puzzles: Puzzle[] }) {
  const { width, height } = useWindowDimensions();
  const { bottom } = useSafeAreaInsets();
  // Every puzzle has a slot in the row. When one is removed, the puzzles on its far
  // side move up, so the one in the center keeps its slot and nothing jumps.
  const [row, setRow] = useState({ puzzles, firstSlot: 0 });
  const [currentSlot, setCurrentSlot] = useState(0);
  const [solvedIds, setSolvedIds] = useState<string[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  // Not saved yet, that comes in phase 4. A new round resets the rolling number.
  const [rating, setRating] = useState<{
    round: number;
    before: number;
    change: number | null;
  }>({ round: 0, before: START_RATING, change: null });

  const position = useSharedValue(0);
  const dragStart = useSharedValue(0);
  const focus = useSharedValue(0);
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

  /** Solved puzzles do not come back once you have left them. */
  function removeSolved(centerSlot: number) {
    setRow((current) => {
      const stays = (puzzle: Puzzle, index: number) =>
        current.firstSlot + index === centerSlot ||
        !solvedIds.includes(puzzle.id);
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
          if (isDone) scheduleOnRN(removeSolved, slot);
        }),
      );
    },
  });

  function handleStart(slot: number) {
    setIsPlaying(true);
    removeSolved(slot);
    setRating(({ round, before, change }) => ({
      round: round + 1,
      before: before + (change ?? 0),
      change: null,
    }));
    position.set(withTiming(slot, ease));
    focus.set(withTiming(1, ease));
  }

  function handleRated(puzzle: Puzzle, result: PuzzleResult) {
    setRating((current) => ({
      ...current,
      change: ratingChange(current.before, puzzle.rating, result),
    }));
  }

  function handleFinish(puzzle: Puzzle, isSolved: boolean) {
    setIsPlaying(false);
    if (isSolved) setSolvedIds((ids) => [...ids, puzzle.id]);
    focus.set(withDelay(SHRINK_DELAY_MS, withTiming(0, ease)));
  }

  return (
    <View style={[styles.screen, { paddingBottom: bottom }]}>
      <PuzzleHeader
        puzzleId={currentPuzzle.id}
        puzzleRating={currentPuzzle.rating}
        rating={rating}
        // Real days come with the saved streak in phase 5.
        streak={solvedIds.length > 0 ? 1 : 0}
      />
      <GestureDetector gesture={swipe}>
        <View style={styles.pages}>
          {row.puzzles.map((puzzle, index) => (
            <PuzzlePage
              key={puzzle.id}
              puzzle={puzzle}
              slot={firstSlot + index}
              isCurrent={firstSlot + index === currentSlot}
              hasPrevious={index > 0}
              hasNext={index < row.puzzles.length - 1}
              boardWidth={boardWidth}
              screenWidth={width}
              position={position}
              focus={focus}
              onStart={() => handleStart(firstSlot + index)}
              onRated={(result) => handleRated(puzzle, result)}
              onFinish={(isSolved) => handleFinish(puzzle, isSolved)}
            />
          ))}
        </View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  pages: { flex: 1, overflow: 'hidden' },
});
