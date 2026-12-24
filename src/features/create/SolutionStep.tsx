import { useRef, useState } from 'react';
import {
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
import { playMove, Position, Side } from '../../lib/puzzle';
import { readSolution } from '../../lib/solution';
import { formatLine } from '../../lib/uci';
import { colors, fonts } from '../../theme';
import { PictureError, pickPicture, PictureSource } from './pickPicture';
import { Reader, ReaderHandle } from './Reader';

type SolutionStepProps = {
  /** The position with the player to move. */
  fen: string;
  orientation: Side;
  onSave: (moves: string[]) => Promise<void>;
};

type Status =
  | { type: 'idle' | 'reading' | 'saving' }
  | { type: 'read'; count: number }
  | { type: 'failed'; message: string };

/** The solution: played on the board for both sides, or read from a picture. */
export function SolutionStep(props: SolutionStepProps) {
  const { fen, orientation, onSave } = props;
  const { width, height } = useWindowDimensions();
  const reader = useRef<ReaderHandle>(null);
  const [moves, setMoves] = useState<string[]>([]);
  /** How many of the moves are on the board. */
  const [shown, setShown] = useState(0);
  const [status, setStatus] = useState<Status>({ type: 'idle' });

  const position = positionAfter(fen, moves.slice(0, shown));
  const boardWidth = Math.floor(Math.min(width, height * 0.5) / 8) * 8;
  const isBusy = status.type === 'reading' || status.type === 'saving';
  // The player has the last move, so an answer after it does not count.
  const solution = moves.length % 2 === 0 ? moves.slice(0, -1) : moves;

  function tryMove(from: string, to: string): boolean {
    const next = playMove(position.fen, from + to);
    if (!next) return false;
    setStatus({ type: 'idle' });
    // The same move keeps the moves after it, any other one replaces them.
    if (moves[shown]?.slice(0, 4) !== from + to) {
      setMoves([...moves.slice(0, shown), from + to]);
    }
    setShown(shown + 1);
    return true;
  }

  async function read(source: PictureSource) {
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
      setMoves(found);
      setShown(found.length);
      setStatus({ type: 'read', count: found.length });
    } catch (error) {
      console.warn('Could not read the solution', error);
      const message =
        error instanceof PictureError
          ? error.message
          : 'This picture could not be read. Try another one.';
      setStatus({ type: 'failed', message });
    }
  }

  async function save() {
    setStatus({ type: 'saving' });
    try {
      await onSave(solution);
    } catch (error) {
      console.error('Could not save the puzzle', error);
      setStatus({ type: 'failed', message: 'The puzzle could not be saved.' });
    }
  }

  let text =
    'Play the best moves for both sides, or take a photo of the solution.';
  if (status.type === 'reading') text = 'Reading the solution';
  else if (status.type === 'failed') text = status.message;
  else if (status.type === 'read') {
    text = `${status.count} ${status.count === 1 ? 'move' : 'moves'} read. Go through them before you save.`;
  } else if (moves.length > 0 && moves.length % 2 === 0) {
    text = 'The solution ends with your move, so the last one is left out.';
  } else if (moves.length > 0) {
    text =
      shown === moves.length && position.isCheckmate
        ? 'Checkmate. You can save the puzzle.'
        : 'Save the puzzle, or play on.';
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
              shown < moves.length ? () => setShown(shown + 1) : undefined
            }
          />
          <IconButton
            icon="undo"
            color={colors.accent}
            label="Remove the last move"
            onPress={
              moves.length > 0 && !isBusy
                ? () => {
                    setMoves(moves.slice(0, -1));
                    setShown(moves.length - 1);
                    setStatus({ type: 'idle' });
                  }
                : undefined
            }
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
          {moves.length > 0 && (
            <Text style={styles.line}>{formatLine(fen, moves)}</Text>
          )}
          <Text
            style={[styles.text, status.type === 'failed' && styles.error]}
            accessibilityLiveRegion="polite"
          >
            {text}
          </Text>
        </View>
      </ScrollView>
      <View style={styles.action}>
        <TextButton
          label="Save puzzle"
          onPress={solution.length > 0 && !isBusy ? save : undefined}
        />
      </View>
      <Reader page="text" ref={reader} />
    </>
  );
}

function positionAfter(fen: string, moves: string[]): Position {
  return moves.reduce<Position>(
    (position, move) => playMove(position.fen, move) ?? position,
    { fen, lastMove: null, isCheckmate: false },
  );
}

const styles = StyleSheet.create({
  content: { alignItems: 'center', gap: 16, paddingBottom: 12 },
  words: { alignSelf: 'stretch', gap: 8, paddingHorizontal: 24 },
  line: {
    color: colors.text,
    fontFamily: fonts.bold,
    fontSize: 20,
    lineHeight: 28,
    textAlign: 'center',
  },
  text: {
    color: colors.textMuted,
    fontFamily: fonts.medium,
    fontSize: 16,
    lineHeight: 22,
    textAlign: 'center',
  },
  error: { color: colors.error },
  action: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 12 },
});
