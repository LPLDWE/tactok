import { useRef, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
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
import { gameResult } from '../../lib/uci';
import { colors } from '../../theme';
import { LineList } from './LineList';
import { PictureError, pickPicture, PictureSource } from './pickPicture';
import { Reader, ReaderHandle } from './Reader';
import { Solver, SolverHandle } from './Solver';
import { SolverBar } from './SolverBar';
import { SolverQuestion } from './SolverQuestion';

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
  const [status, setStatus] = useState<Status>('idle');
  /** Until the player has decided for or against Stockfish. */
  const [isUndecided, setIsUndecided] = useState(true);
  const [hasNoEngine, setHasNoEngine] = useState(false);
  /** How many moves Stockfish suggests, or null to let it decide. */
  const [length, setLength] = useState<number | null>(null);
  /** Where the last suggestion started, until something else is changed. */
  const [origin, setOrigin] = useState<Origin | null>(null);

  const played = line.slice(0, shown);
  const position = positionAfter(fen, played);
  const boardWidth = Math.floor(Math.min(width, height * 0.46) / 8) * 8;
  const isThinking = status === 'thinking';
  const isBusy = status === 'reading' || status === 'saving';
  const isAsking = isUndecided && !hasNoEngine && !gameResult(fen);
  const solution = finishLines(lines);

  /** Lets Stockfish go on from a position in the solution. */
  async function suggest(from: Origin, moveCount: number | null) {
    const start = positionAfter(fen, from.played).fen;
    setOrigin(from);
    setLines(from.lines);
    setLine(from.played);
    setShown(from.played.length);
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
    setOrigin(null);
    setStatus('idle');
  }

  function tryMove(from: string, to: string): boolean {
    // A known move can also be a promotion to another piece.
    const known = movesAfter(lines, played).find(
      (move) => move.slice(0, 4) === from + to,
    );
    const next = playMove(position.fen, known ?? from + to);
    if (!next) return false;
    setIsUndecided(false);
    stop();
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
    setShown(path.length);
  }

  function remove() {
    stop();
    const changed = removeMove(lines, played);
    setLines(changed);
    showMove(changed, played.slice(0, -1));
  }

  async function read(source: PictureSource) {
    stop();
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
              suggest({ lines, played }, length);
            }}
            onNo={() => setIsUndecided(false)}
          />
        ) : (
          <>
            <ControlBar>
              <IconButton
                icon="arrow-back"
                color={colors.accent}
                label="Previous move"
                onPress={shown > 0 ? () => setShown(shown - 1) : undefined}
              />
              <IconButton
                icon="arrow-forward"
                color={colors.accent}
                label="Next move"
                onPress={
                  shown < line.length ? () => setShown(shown + 1) : undefined
                }
              />
              <IconButton
                icon="delete-outline"
                color={colors.accent}
                label="Delete this move and what follows it"
                onPress={shown > 0 && !isBusy ? remove : undefined}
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
              ) : (
                <LineList
                  fen={fen}
                  lines={lines}
                  played={played}
                  onSelect={(selected, moveCount) => {
                    setLine(selected);
                    setShown(moveCount);
                  }}
                />
              )}
              {!hasNoEngine && (
                <SolverBar
                  length={length}
                  isThinking={isThinking}
                  onLengthChange={(next) => {
                    setLength(next);
                    // Shows at once what the other length looks like.
                    if (origin) suggest(origin, next);
                  }}
                  onStart={
                    isBusy || gameResult(position.fen)
                      ? undefined
                      : () => suggest({ lines, played }, length)
                  }
                  onStop={stop}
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
  words: { alignSelf: 'stretch', gap: 10, paddingHorizontal: 20 },
  action: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 12 },
});
