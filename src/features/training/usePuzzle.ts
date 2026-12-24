import { useEffect, useEffectEvent, useState } from 'react';
import { PuzzleResult } from '../../lib/elo';
import { playMove, Position, Puzzle, sideToMove } from '../../lib/puzzle';
import { vibrate } from './haptics';

const AUTO_MOVE_DELAY_MS = 700;
/** How long a move is marked as right or wrong. */
const FEEDBACK_MS = 700;

export type PuzzleStatus =
  | 'ready'
  | 'opponent'
  | 'yourTurn'
  | 'tip'
  | 'wrong'
  | 'review'
  | 'solution'
  | 'solved';

export type PuzzleEvents = {
  /** Called at most once, with the first result. */
  onRated: (result: PuzzleResult) => void;
  /** Called at the end, with false if the solution was shown. */
  onFinish: (isSolved: boolean) => void;
};

export function usePuzzle(puzzle: Puzzle, { onRated, onFinish }: PuzzleEvents) {
  const [isStarted, setIsStarted] = useState(false);
  // Every position so far, so the arrows can step through them.
  const [positions, setPositions] = useState<Position[]>([
    { fen: puzzle.fen, lastMove: null, isCheckmate: false },
  ]);
  const [viewedIndex, setViewedIndex] = useState(0);
  // The last try, for as long as it is marked on the board.
  const [feedback, setFeedback] = useState<{
    square: string;
    isCorrect: boolean;
    position: Position;
  } | null>(null);
  const [isLastTryWrong, setIsLastTryWrong] = useState(false);
  const [hasAttempted, setHasAttempted] = useState(false);
  const [isTipShown, setIsTipShown] = useState(false);
  const [isSolutionShown, setIsSolutionShown] = useState(false);
  const [hasUsedTip, setHasUsedTip] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);

  const latestIndex = positions.length - 1;
  const latest = positions[latestIndex];
  const isFinished = latest.isCheckmate || latestIndex === puzzle.moves.length;
  // A wrong move is only on the board while it is marked, then it is undone.
  const wrongPosition =
    feedback && !feedback.isCorrect ? feedback.position : null;
  // The opponent plays moves 0, 2, 4, ... and the player the ones in between.
  const isOpponentsTurn = !isFinished && latestIndex % 2 === 0;
  const isViewingLatest = viewedIndex === latestIndex;
  // The solution plays the player's moves too.
  const isAutoMove =
    isStarted && (isOpponentsTurn || (isSolutionShown && !isFinished));
  const canMove =
    isStarted &&
    !isFinished &&
    !isAutoMove &&
    isViewingLatest &&
    !wrongPosition;
  const isSolved = isFinished && !isSolutionShown;

  function addPosition(position: Position) {
    setPositions([...positions, position]);
    setViewedIndex(positions.length);
    setFeedback(null);
    setIsLastTryWrong(false);
    setIsTipShown(false);
  }

  // Only the first result counts for the rating.
  function fail() {
    if (!hasFailed) onRated('failed');
    setHasFailed(true);
  }

  const playAutoMove = useEffectEvent(() => {
    const next = playMove(latest.fen, puzzle.moves[latestIndex]);
    if (!next) return;
    addPosition(next);
    if (positions.length === puzzle.moves.length) onFinish(false);
  });

  useEffect(() => {
    if (!isAutoMove) return;
    const timer = setTimeout(() => playAutoMove(), AUTO_MOVE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [isAutoMove, latestIndex]);

  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(null), FEEDBACK_MS);
    return () => clearTimeout(timer);
  }, [feedback]);

  /** Returns true if the move is now on the board, even if only for a moment. */
  function tryMove(from: string, to: string): boolean {
    if (!canMove) return false;
    const expected = puzzle.moves[latestIndex];
    const next = playMove(latest.fen, from + to);
    if (!next) return false; // Illegal, this does not count as an attempt.

    setHasAttempted(true);
    // Any checkmate solves the puzzle, even if it is not the listed one.
    if (from + to === expected.slice(0, 4) || next.isCheckmate) {
      addPosition(next);
      setFeedback({ square: to, isCorrect: true, position: next });
      if (next.isCheckmate || positions.length === puzzle.moves.length) {
        // Solving with a tip does not change the rating.
        if (!hasFailed && !hasUsedTip) onRated('solved');
        onFinish(true);
        vibrate('solved');
      } else {
        vibrate('move');
      }
      return true;
    }
    fail();
    vibrate('wrong');
    setFeedback({ square: to, isCorrect: false, position: next });
    setIsLastTryWrong(true);
    setIsTipShown(false);
    return true;
  }

  function step(direction: -1 | 1) {
    setViewedIndex((index) =>
      Math.min(Math.max(index + direction, 0), latestIndex),
    );
    setFeedback(null);
    setIsLastTryWrong(false);
  }

  let status: PuzzleStatus = 'yourTurn';
  if (!isStarted) status = 'ready';
  else if (isSolved) status = 'solved';
  else if (isSolutionShown) status = 'solution';
  else if (!isViewingLatest) status = 'review';
  else if (isOpponentsTurn) status = 'opponent';
  else if (isLastTryWrong) status = 'wrong';
  else if (isTipShown) status = 'tip';

  return {
    position: wrongPosition ?? positions[viewedIndex],
    positions,
    viewedIndex,
    playerSide: (sideToMove(puzzle.fen) === 'white' ? 'black' : 'white') as
      'white' | 'black',
    status,
    feedback,
    isStarted,
    isFinished,
    isGameOver: isFinished || isSolutionShown,
    isPlaying: isStarted && !isFinished,
    tipSquare:
      isTipShown && canMove ? puzzle.moves[latestIndex].slice(0, 2) : null,
    canMove,
    canShowSolution: canMove && hasAttempted,
    canStepBack: viewedIndex > 0,
    canStepForward: !isViewingLatest,
    start: () => setIsStarted(true),
    tryMove,
    stepBack: () => step(-1),
    stepForward: () => step(1),
    toggleTip: () => {
      setIsTipShown(!isTipShown);
      setHasUsedTip(true);
      setIsLastTryWrong(false);
    },
    showSolution: () => {
      setIsSolutionShown(true);
      fail();
      setIsTipShown(false);
      setIsLastTryWrong(false);
    },
  };
}
