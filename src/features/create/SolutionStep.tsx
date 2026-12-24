import { useRef, useState } from 'react';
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
import { SolverPanel } from './SolverPanel';

type SolutionStepProps = {
  /** The position with the player to move. */
  fen: string;
  orientation: Side;
  onSave: (lines: Lines) => Promise<void>;
  onError: (message: string) => void;
};

type Status =
  | { type: 'idle' | 'thinking' | 'reading' | 'saving' }
  /** With the name of the brilliant move, if there is one. */
  | { type: 'suggested'; brilliant: string | null }
  | { type: 'read'; count: number };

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
  const [status, setStatus] = useState<Status>({ type: 'idle' });
  const [hasNoEngine, setHasNoEngine] = useState(false);
  /** How many moves Stockfish suggests, or null to let it decide. */
  const [length, setLength] = useState<number | null>(null);
  /** Where the last suggestion started, until something else is changed. */
  const [origin, setOrigin] = useState<Origin | null>(null);

  const played = line.slice(0, shown);
  const position = positionAfter(fen, played);
  const boardWidth = Math.floor(Math.min(width, height * 0.42) / 8) * 8;
  const isThinking = status.type === 'thinking';
  const isBusy = status.type === 'reading' || status.type === 'saving';
  const solution = finishLines(lines);
  const isPlayersMove = shown % 2 === 1;
  const choices = shown > 0 ? movesAfter(lines, played.slice(0, -1)).length : 0;

  /** Lets Stockfish go on from a position in the solution. */
  async function suggest(from: Origin, moveCount: number | null) {
    const start = positionAfter(fen, from.played).fen;
    let brilliant: string | null = null;
    setOrigin(from);
    setLines(from.lines);
    setLine(from.played);
    setShown(from.played.length);
    setStatus({ type: 'thinking' });
    const isDone = await solver.current?.suggest(
      start,
      { player: sideToMove(fen), length: moveCount },
      (suggestion) => {
        const { moves } = suggestion;
        let next = from.lines;
        moves.forEach((move, index) => {
          const before = [...from.played, ...moves.slice(0, index)];
          next = addMove(next, before, move);
        });
        setLines(next);
        setLine([...from.played, ...moves]);
        if (suggestion.brilliant !== null) {
          brilliant = nameMoves(start, moves)[suggestion.brilliant];
        }
      },
    );
    // Whatever stopped it has set another status.
    if (isDone) setStatus({ type: 'suggested', brilliant });
  }

  function stop() {
    solver.current?.stop();
    setOrigin(null);
    setStatus({ type: 'idle' });
  }

  function tryMove(from: string, to: string): boolean {
    // A known move can also be a promotion to another piece.
    const known = movesAfter(lines, played).find(
      (move) => move.slice(0, 4) === from + to,
    );
    const next = playMove(position.fen, known ?? from + to);
    if (!next) return false;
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
      setStatus({ type: 'reading' });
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
      setStatus({ type: 'read', count: found.length });
    } catch (error) {
      console.warn('Could not read the solution', error);
      setStatus({ type: 'idle' });
      onError(
        error instanceof PictureError
          ? error.message
          : 'This picture could not be read. Try another one.',
      );
    }
  }

  async function save() {
    setStatus({ type: 'saving' });
    try {
      await onSave(solution);
    } catch (error) {
      console.error('Could not save the puzzle', error);
      setStatus({ type: 'idle' });
      onError('The puzzle could not be saved.');
    }
  }

  let text =
    'Take a photo of the solution, ask Stockfish, or play the moves yourself.';
  if (isThinking) text = 'Stockfish is looking for the solution.';
  else if (status.type === 'reading') text = 'Reading the solution.';
  else if (choices > 1) {
    text = isPlayersMove
      ? `${choices} moves count as right here. Delete the wrong ones.`
      : `The opponent has ${choices} answers here and plays one of them.`;
  } else if (status.type === 'suggested') {
    text = status.brilliant
      ? `The brilliant move is ${status.brilliant}. Play other moves to change the solution.`
      : 'Suggested by Stockfish. Play other moves to change it.';
  } else if (status.type === 'read') {
    text = `${status.count} ${status.count === 1 ? 'move' : 'moves'} read. Go through them before you save.`;
  } else if (line.length > 0 && line.length % 2 === 0) {
    text = 'The solution ends with your move, so the last one is left out.';
  } else if (lines.length > 0) {
    text = 'Play another move to add a variation.';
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
          <View style={styles.status}>
            {(isThinking || status.type === 'reading') && (
              <ActivityIndicator color={colors.accent} />
            )}
            <Text style={styles.text} accessibilityLiveRegion="polite">
              {text}
            </Text>
          </View>
          <LineList
            fen={fen}
            lines={lines}
            played={played}
            onSelect={(selected, moveCount) => {
              setLine(selected);
              setShown(moveCount);
            }}
          />
          {!hasNoEngine && (
            <SolverPanel
              length={length}
              isThinking={isThinking}
              isFromHere={shown > 0}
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
      </ScrollView>
      <View style={styles.action}>
        <TextButton
          label="Save puzzle"
          onPress={
            solution.length > 0 && !isBusy && !isThinking ? save : undefined
          }
        />
      </View>
      <Reader page="text" ref={reader} />
      {!hasNoEngine && (
        <Solver
          ref={solver}
          onError={() => {
            setHasNoEngine(true);
            setStatus({ type: 'idle' });
            onError('Stockfish could not start. Play the moves yourself.');
          }}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  content: { alignItems: 'center', gap: 16, paddingBottom: 12 },
  words: { alignSelf: 'stretch', gap: 10, paddingHorizontal: 20 },
  status: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  text: {
    flex: 1,
    color: colors.textMuted,
    fontFamily: fonts.medium,
    fontSize: 16,
    lineHeight: 22,
  },
  action: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 12 },
});
