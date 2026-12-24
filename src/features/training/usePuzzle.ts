import { useEffect, useEffectEvent, useState } from 'react';
import { PuzzleResult } from '../../lib/elo';
import { movesAfter } from '../../lib/lines';
import { playerSide, playMove, Position, Puzzle } from '../../lib/puzzle';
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
  /** The moves between the positions. */
  const [moves, setMoves] = useState<string[]>([]);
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
  // With variations, there can be more than one right move.
  const nextMoves = movesAfter(puzzle.lines, moves);
  const isFinished = latest.isCheckmate || nextMoves.length === 0;
  // A wrong move is only on the board while it is marked, then it is undone.
  const wrongPosition =
    feedback && !feedback.isCorrect ? feedback.position : null;
  // The two take turns. Only in the player's own puzzles, the player starts.
  const isOpponentsTurn =
    !isFinished && latestIndex % 2 === (puzzle.isOwn ? 1 : 0);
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

  /** Returns true if the puzzle is over now. */
  function play(move: string, position: Position): boolean {
    const played = [...moves, move];
    setMoves(played);
    setPositions([...positions, position]);
    setViewedIndex(positions.length);
    setFeedback(null);
    setIsLastTryWrong(false);
    setIsTipShown(false);
    return (
      position.isCheckmate || movesAfter(puzzle.lines, played).length === 0
    );
  }

  // Only the first result counts for the rating.
  function fail() {
    if (!hasFailed) onRated('failed');
    setHasFailed(true);
  }

  const playAutoMove = useEffectEvent(() => {
    // The opponent does not always choose the same variation. The solution is
    // the main line.
    const choice = isSolutionShown
      ? 0
      : Math.floor(Math.random() * nextMoves.length);
    const next = playMove(latest.fen, nextMoves[choice]);
    if (!next) return;
    if (play(nextMoves[choice], next)) onFinish(false);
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
    const expected = nextMoves.find((move) => move.slice(0, 4) === from + to);
    const next = playMove(latest.fen, expected ?? from + to);
    if (!next) return false; // Illegal, this does not count as an attempt.

    setHasAttempted(true);
    // Any checkmate solves the puzzle, even if it is not the listed one.
    if (expected || next.isCheckmate) {
      const isOver = play(expected ?? from + to, next);
      setFeedback({ square: to, isCorrect: true, position: next });
      if (isOver) {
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
    playerSide: playerSide(puzzle),
    status,
    feedback,
    isStarted,
    isFinished,
    isGameOver: isFinished || isSolutionShown,
    isPlaying: isStarted && !isFinished,
    tipSquare: isTipShown && canMove ? nextMoves[0].slice(0, 2) : null,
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
