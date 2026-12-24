import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector, useTapGesture } from 'react-native-gesture-handler';
import Animated, {
  interpolate,
  SharedValue,
  useAnimatedStyle,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Board } from '../../components/Board';
import { BoardSkeleton } from '../../components/BoardSkeleton';
import { Puzzle } from '../../lib/puzzle';
import { AnalysisModal } from '../analysis/AnalysisModal';
import { PuzzleControls } from './PuzzleControls';
import { PuzzleFooter } from './PuzzleFooter';
import { PuzzleEvents, usePuzzle } from './usePuzzle';

/** How big the board is while you swipe, compared to while you play. */
const BROWSE_SCALE = 0.8;
const GAP = 14;

/** How far the pages are apart. While you play, the neighbours are off screen. */
export function pageDistance(
  focus: number,
  boardWidth: number,
  screenWidth: number,
): number {
  'worklet';
  const browseDistance = boardWidth * BROWSE_SCALE + GAP;
  return interpolate(focus, [0, 1], [browseDistance, screenWidth + GAP]);
}

type PuzzlePageProps = PuzzleEvents & {
  puzzle: Puzzle;
  /** The place in the row. */
  slot: number;
  isCurrent: boolean;
  /** False while the board would make a swipe stutter. */
  isBoardLoaded: boolean;
  hasPrevious: boolean;
  hasNext: boolean;
  boardWidth: number;
  screenWidth: number;
  /** The page in the center, with fractions during a swipe. */
  position: SharedValue<number>;
  /** 0 while browsing, 1 while playing. */
  focus: SharedValue<number>;
  onStart: () => void;
  onSettings: () => void;
  /** Set once every puzzle is finished. */
  onContinue?: () => void;
};

export function PuzzlePage(props: PuzzlePageProps) {
  const { puzzle, slot, isCurrent, hasPrevious, hasNext } = props;
  const { isBoardLoaded, boardWidth, screenWidth } = props;
  const {
    position,
    focus,
    onStart,
    onSettings,
    onContinue,
    onRated,
    onFinish,
  } = props;
  const game = usePuzzle(puzzle, { onRated, onFinish });
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const pageStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateX:
          (slot - position.value) *
          pageDistance(focus.value, boardWidth, screenWidth),
      },
    ],
  }));
  const boardStyle = useAnimatedStyle(() => {
    const distance = Math.min(Math.abs(slot - position.value), 1);
    return {
      opacity: interpolate(distance, [0, 1], [1, 0.4]),
      transform: [
        { scale: interpolate(focus.value, [0, 1], [BROWSE_SCALE, 1]) },
      ],
    };
  });
  // Moves against the page, so the bar stays in place while the boards slide.
  const controlsStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateX:
          (position.value - slot) *
          pageDistance(focus.value, boardWidth, screenWidth),
      },
    ],
  }));
  // The pages overlap below the boards, so only the one in the center is visible.
  const footerStyle = useAnimatedStyle(() => ({
    opacity: Math.max(1 - Math.abs(slot - position.value) * 2.5, 0),
  }));

  function start() {
    game.start();
    onStart();
  }
  const canStart = isCurrent && isBoardLoaded && !game.isStarted;
  // A gesture instead of a Pressable, because it fails as soon as you swipe.
  const tap = useTapGesture({
    enabled: canStart,
    maxDistance: 8,
    onActivate: () => {
      'worklet';
      scheduleOnRN(start);
    },
  });

  let hint = 'That was the last puzzle';
  if (hasNext) hint = 'Swipe to the next puzzle';
  else if (hasPrevious) hint = 'Swipe back to the other puzzles';

  return (
    <Animated.View
      style={[styles.page, pageStyle]}
      pointerEvents={isCurrent ? 'box-none' : 'none'}
      aria-hidden={!isCurrent}
    >
      <Animated.View
        style={[
          styles.board,
          { width: boardWidth, height: boardWidth },
          boardStyle,
        ]}
      >
        {isBoardLoaded && (
          <Board
            position={game.position}
            orientation={game.playerSide}
            width={boardWidth}
            canMove={game.canMove}
            wrongMove={game.wrongMove}
            hintSquare={game.tipSquare}
            onMove={game.tryMove}
          />
        )}
        {!isBoardLoaded && <BoardSkeleton width={boardWidth} />}
        {/* Covers the board, so that you swipe the page and not a piece. */}
        {!game.isPlaying && (
          <GestureDetector gesture={tap}>
            <View
              style={StyleSheet.absoluteFill}
              accessible={canStart}
              accessibilityRole="button"
              accessibilityLabel="Start puzzle"
              // Screen readers do not trigger gestures.
              onAccessibilityTap={canStart ? start : undefined}
            />
          </GestureDetector>
        )}
      </Animated.View>
      <Animated.View
        style={[styles.controls, !isCurrent && styles.hidden, controlsStyle]}
      >
        <PuzzleControls
          isStarted={game.isStarted}
          isTipShown={game.tipSquare !== null}
          isGameOver={game.isGameOver}
          onBack={game.canStepBack ? game.stepBack : undefined}
          onForward={game.canStepForward ? game.stepForward : undefined}
          onTip={game.canMove ? game.toggleTip : undefined}
          // Like in a real game: try a move first, then you can see the solution.
          onSolution={game.canShowSolution ? game.showSolution : undefined}
          onAnalyze={game.isFinished ? () => setIsAnalyzing(true) : undefined}
          onSettings={game.isPlaying ? undefined : onSettings}
        />
      </Animated.View>
      <Animated.View style={[styles.footer, footerStyle]}>
        <PuzzleFooter
          playerSide={game.playerSide}
          status={game.status}
          hint={game.isFinished && !onContinue ? hint : null}
          onContinue={onContinue}
        />
      </Animated.View>
      <AnalysisModal
        isOpen={isAnalyzing}
        positions={game.positions}
        startIndex={game.viewedIndex}
        orientation={game.playerSide}
        boardWidth={boardWidth}
        onClose={() => setIsAnalyzing(false)}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  page: { ...StyleSheet.absoluteFill, alignItems: 'center' },
  board: { zIndex: 1 },
  controls: { alignSelf: 'stretch', marginTop: 16 },
  hidden: { opacity: 0 },
  footer: { flex: 1, alignSelf: 'stretch' },
});
