import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { Board } from '../../components/Board';
import { ControlBar } from '../../components/ControlBar';
import { IconButton } from '../../components/IconButton';
import { TextButton } from '../../components/TextButton';
import {
  addMove,
  finishLines,
  Lines,
  movesAfter,
  removeMove,
} from '../../lib/lines';
import { playMove, positionAfter, Side, sideToMove } from '../../lib/puzzle';
import { readSolution } from '../../lib/solution';
import { gameResult, nameMoves } from '../../lib/uci';
import { colors, fonts } from '../../theme';
import { LineList } from './LineList';
import { PictureError, pickPicture, PictureSource } from './pickPicture';
import { Reader, ReaderHandle } from './Reader';
import { Solver, SolverHandle } from './Solver';
import { SolverButton } from './SolverButton';
import { SolverQuestion } from './SolverQuestion';
import { SolverSheet } from './SolverSheet';

/** Long enough to follow every move on the board. */
const REPLAY_MS = 700;

type SolutionStepProps = {
  /** The position with the player to move. */
  fen: string;
  orientation: Side;
  onSave: (lines: Lines) => Promise<void>;
  onError: (message: string) => void;
};

type Status = 'idle' | 'thinking' | 'reading' | 'saving';

type Origin = { lines: Lines; played: string[] };

/**
 * The solution: read from a picture, suggested by Stockfish or played on the
 * board. All of them can be changed, and have variations.
 */
export function SolutionStep(props: SolutionStepProps) {
  const { fen, orientation, onSave, onError } = props;
  const { width, height } = useWindowDimensions();
  const reader = useRef<ReaderHandle>(null);
  const solver = useRef<SolverHandle>(null);
  const [lines, setLines] = useState<Lines>([]);
  /** The line that the arrows step through. */
  const [line, setLine] = useState<string[]>([]);
  /** How many of its moves are on the board. */
  const [shown, setShown] = useState(0);
  /** New moves are played on the board one by one, until the player takes over. */
  const [isReplaying, setIsReplaying] = useState(false);
  const [status, setStatus] = useState<Status>('idle');
  /** Until the player has decided for or against Stockfish. */
  const [isUndecided, setIsUndecided] = useState(true);
  const [hasNoEngine, setHasNoEngine] = useState(false);
  const [isSolverOpen, setIsSolverOpen] = useState(false);
  /** Where the last suggestion started, until something else is changed. */
  const [origin, setOrigin] = useState<Origin | null>(null);

  const played = line.slice(0, shown);
  const position = positionAfter(fen, played);
  const boardWidth = Math.floor(Math.min(width, height * 0.46) / 8) * 8;
  const isThinking = status === 'thinking';
  const isBusy = status === 'reading' || status === 'saving';
  const isAsking = isUndecided && !hasNoEngine && !gameResult(fen);
  const solution = finishLines(lines);

  // Another try replaces the last one. Anywhere in between, Stockfish starts there.
  const isAtLastTry = shown === line.length || shown === origin?.played.length;
  const nextOrigin = origin && isAtLastTry ? origin : { lines, played };

  useEffect(() => {
    if (!isReplaying || shown >= line.length) return;
    const timer = setTimeout(() => setShown(shown + 1), REPLAY_MS);
    return () => clearTimeout(timer);
  }, [isReplaying, shown, line.length]);

  /** Shows a position that the player has chosen. */
  function goTo(moveCount: number) {
    setIsReplaying(false);
    setShown(moveCount);
  }

  /** Lets Stockfish go on from a position in the solution. */
  async function suggest(from: Origin, moveCount: number | null) {
    const start = positionAfter(fen, from.played).fen;
    setOrigin(from);
    setLines(from.lines);
    setLine(from.played);
    setShown(from.played.length);
    setIsReplaying(true);
    setStatus('thinking');
    const isDone = await solver.current?.suggest(
      start,
      { player: sideToMove(fen), length: moveCount },
      (moves) => {
        let next = from.lines;
        moves.forEach((move, index) => {
          const before = [...from.played, ...moves.slice(0, index)];
          next = addMove(next, before, move);
        });
        setLines(next);
        setLine([...from.played, ...moves]);
      },
    );
    // Whatever stopped it has set the status itself.
    if (isDone) setStatus('idle');
  }

  function stop() {
    solver.current?.stop();
    setStatus('idle');
  }

  /** Before the player changes the solution. */
  function takeOver() {
    stop();
    setOrigin(null);
  }

  function tryMove(from: string, to: string): boolean {
    // A known move can also be a promotion to another piece.
    const known = movesAfter(lines, played).find(
      (move) => move.slice(0, 4) === from + to,
    );
    const next = playMove(position.fen, known ?? from + to);
    if (!next) return false;
    setIsUndecided(false);
    takeOver();
    const path = [...played, known ?? from + to];
    const changed = addMove(lines, played, path[shown]);
    setLines(changed);
    showMove(changed, path);
    return true;
  }

  /** Shows the last one of the moves, with the arrows on a line through it. */
  function showMove(all: Lines, path: string[]) {
    const isOnPath = (other: string[]) =>
      path.every((move, index) => other[index] === move);
    // Stays on the line of the arrows if possible.
    setLine(
      [line, ...all].filter(isOnPath).find((l) => all.includes(l)) ?? path,
    );
    goTo(path.length);
  }

  /** At the start, this removes everything. */
  function remove() {
    takeOver();
    const changed = removeMove(lines, played);
    setLines(changed);
    showMove(changed, played.slice(0, -1));
  }

  async function read(source: PictureSource) {
    takeOver();
    try {
      // Cropping helps, because a page is full of other solutions.
      const picture = await pickPicture(source, { canCrop: true });
      if (!picture) return;
      setStatus('reading');
      const text = await reader.current!.run('readText', picture);
      const found = readSolution(fen, text as string);
      if (found.length === 0) {
        throw new PictureError(
          'No solution found that fits this position. Try a sharper photo, or play the moves.',
        );
      }
      setLines([found]);
      setLine(found);
      setShown(0);
      setIsReplaying(true);
      setStatus('idle');
    } catch (error) {
      console.warn('Could not read the solution', error);
      setStatus('idle');
      onError(
        error instanceof PictureError
          ? error.message
          : 'This picture could not be read. Try another one.',
      );
    }
  }

  async function save() {
    setStatus('saving');
    try {
      await onSave(solution);
    } catch (error) {
      console.error('Could not save the puzzle', error);
      setStatus('idle');
      onError('The puzzle could not be saved.');
    }
  }

  return (
    <>
      <ScrollView contentContainerStyle={styles.content}>
        <Board
          position={position}
          orientation={orientation}
          width={boardWidth}
          canMove={!isBusy && !position.isCheckmate}
          hintSquare={null}
          onMove={tryMove}
        />
        {isAsking ? (
          <SolverQuestion
            onYes={() => {
              setIsUndecided(false);
              suggest({ lines, played }, null);
            }}
            onNo={() => setIsUndecided(false)}
          />
        ) : (
          <>
            <ControlBar
              aside={
                !hasNoEngine && (
                  <SolverButton
                    isThinking={isThinking}
                    onOpen={
                      isBusy || gameResult(position.fen)
                        ? undefined
                        : () => setIsSolverOpen(true)
                    }
                    onStop={stop}
                  />
                )
              }
            >
              <IconButton
                icon="arrow-back"
                color={colors.accent}
                label="Previous move"
                onPress={shown > 0 ? () => goTo(shown - 1) : undefined}
              />
              <IconButton
                icon="arrow-forward"
                color={colors.accent}
                label="Next move"
                onPress={
                  shown < line.length ? () => goTo(shown + 1) : undefined
                }
              />
              <IconButton
                icon="delete-outline"
                color={colors.accent}
                label={
                  shown > 0
                    ? 'Delete this move and what follows it'
                    : 'Delete the whole solution'
                }
                onPress={lines.length > 0 && !isBusy ? remove : undefined}
              />
              <IconButton
                icon="photo-camera"
                color={colors.accent}
                label="Take a photo of the solution"
                onPress={isBusy ? undefined : () => read('camera')}
              />
              <IconButton
                icon="image"
                color={colors.accent}
                label="Choose a picture of the solution"
                onPress={isBusy ? undefined : () => read('library')}
              />
            </ControlBar>
            <View style={styles.words}>
              {status === 'reading' ? (
                <ActivityIndicator
                  color={colors.accent}
                  accessibilityLabel="Reading the solution"
                />
              ) : lines.length === 0 ? (
                <Text style={styles.empty} accessibilityLiveRegion="polite">
                  {isThinking
                    ? 'Stockfish is looking for the best move.'
                    : 'Play the moves for both sides.'}
                </Text>
              ) : (
                <LineList
                  fen={fen}
                  lines={lines}
                  played={played}
                  onSelect={(selected, moveCount) => {
                    setOrigin(null);
                    setLine(selected);
                    goTo(moveCount);
                  }}
                />
              )}
            </View>
          </>
        )}
      </ScrollView>
      {!isAsking && (
        <View style={styles.action}>
          <TextButton
            label="Save puzzle"
            onPress={
              solution.length > 0 && !isBusy && !isThinking ? save : undefined
            }
          />
        </View>
      )}
      <SolverSheet
        isOpen={isSolverOpen}
        player={sideToMove(fen)}
        lastMove={nameMoves(fen, nextOrigin.played).at(-1) ?? null}
        onClose={() => setIsSolverOpen(false)}
        onStart={(length) => suggest(nextOrigin, length)}
      />
      <Reader page="text" ref={reader} />
      {!hasNoEngine && (
        <Solver
          ref={solver}
          onError={() => {
            setHasNoEngine(true);
            setStatus('idle');
            onError('Stockfish could not start. Play the moves yourself.');
          }}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, alignItems: 'center', gap: 16, paddingBottom: 12 },
  words: { alignSelf: 'stretch', paddingHorizontal: 20 },
  empty: {
    color: colors.textMuted,
    fontFamily: fonts.medium,
    fontSize: 16,
    lineHeight: 23,
    textAlign: 'center',
  },
  action: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 12 },
});
