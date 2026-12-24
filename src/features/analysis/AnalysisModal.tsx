import { useState } from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Board } from '../../components/Board';
import { ControlBar } from '../../components/ControlBar';
import { IconButton } from '../../components/IconButton';
import { playMove, Position, Side } from '../../lib/puzzle';
import {
  Evaluation,
  formatLine,
  formatScore,
  gameResult,
  winningChance,
} from '../../lib/uci';
import { colors, fonts } from '../../theme';
import { Engine } from './Engine';
import { EvaluationBar } from './EvaluationBar';

/** More half moves than this are hard to follow. */
const LINE_LENGTH = 8;

type AnalysisProps = {
  /** The moves of the game so far. */
  positions: Position[];
  startIndex: number;
  /** The side at the bottom. */
  orientation: Side;
  boardWidth: number;
  onClose: () => void;
};

/** Try out moves for both sides, while Stockfish says how good they are. */
export function AnalysisModal(props: AnalysisProps & { isOpen: boolean }) {
  const { isOpen, ...analysis } = props;
  return (
    <Modal
      visible={isOpen}
      animationType="slide"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={props.onClose}
    >
      {/* A modal is a window of its own, so gestures need their own root. */}
      <GestureHandlerRootView style={styles.root}>
        <Analysis {...analysis} />
      </GestureHandlerRootView>
    </Modal>
  );
}

function Analysis(props: AnalysisProps) {
  const { orientation, boardWidth, onClose } = props;
  const { top, bottom } = useSafeAreaInsets();
  // A copy, so that trying out moves does not change the puzzle.
  const [positions, setPositions] = useState(props.positions);
  const [index, setIndex] = useState(props.startIndex);
  const [latest, setLatest] = useState<Evaluation | null>(null);
  const [hasFailed, setHasFailed] = useState(false);

  const position = positions[index];
  const result = gameResult(position.fen);
  const evaluation = latest?.fen === position.fen ? latest : null;
  const bestMove = evaluation?.moves[0];

  function tryMove(from: string, to: string): boolean {
    const next = playMove(position.fen, from + to);
    if (!next) return false;
    // The same move as in the game keeps the moves after it.
    if (positions[index + 1]?.fen !== next.fen) {
      setPositions([...positions.slice(0, index + 1), next]);
    }
    setIndex(index + 1);
    return true;
  }

  // Counts from the current value, because taps can be faster than a render.
  function step(direction: -1 | 1) {
    setIndex((current) =>
      Math.min(Math.max(current + direction, 0), positions.length - 1),
    );
  }

  let title = '…';
  let text = 'Stockfish is thinking.';
  if (result) {
    title = result;
    text = 'Go back to look at other moves.';
  } else if (hasFailed) {
    title = 'No analysis';
    text = 'Stockfish could not start. Close this and try again.';
  } else if (evaluation) {
    title = formatScore(evaluation.score);
    text = formatLine(evaluation.fen, evaluation.moves.slice(0, LINE_LENGTH));
  }

  // Keeps its place while the engine starts to think about a new position.
  const [chance, setChance] = useState(0.5);
  function handleEvaluation(next: Evaluation) {
    setLatest(next);
    setChance(winningChance(next.score));
  }

  return (
    <View style={[styles.screen, { paddingTop: top, paddingBottom: bottom }]}>
      <View style={styles.header}>
        <Text style={styles.heading} accessibilityRole="header">
          Analysis
        </Text>
        <IconButton
          icon="close"
          color={colors.text}
          label="Close"
          onPress={onClose}
        />
      </View>
      <View style={styles.board}>
        <EvaluationBar chance={chance} side={orientation} width={boardWidth} />
        <Board
          position={position}
          orientation={orientation}
          width={boardWidth}
          canMove={!result}
          wrongMove={null}
          hintSquare={null}
          bestMove={
            bestMove
              ? { from: bestMove.slice(0, 2), to: bestMove.slice(2, 4) }
              : null
          }
          onMove={tryMove}
        />
      </View>
      <ControlBar>
        <IconButton
          icon="arrow-back"
          color={colors.accent}
          label="Previous move"
          onPress={index > 0 ? () => step(-1) : undefined}
        />
        <IconButton
          icon="arrow-forward"
          color={colors.accent}
          label="Next move"
          onPress={index < positions.length - 1 ? () => step(1) : undefined}
        />
      </ControlBar>
      <View style={styles.footer}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.text}>{text}</Text>
        {evaluation && !result && !hasFailed && (
          <Text style={styles.depth}>Depth {evaluation.depth}</Text>
        )}
      </View>
      {!hasFailed && (
        <Engine
          fen={result ? null : position.fen}
          onEvaluation={handleEvaluation}
          onError={() => setHasFailed(true)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  screen: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: 20,
    paddingRight: 8,
    paddingVertical: 8,
  },
  heading: {
    color: colors.text,
    fontFamily: fonts.bold,
    fontSize: 26,
    lineHeight: 34,
  },
  board: { alignItems: 'center', marginBottom: 16 },
  footer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  title: {
    color: colors.text,
    fontFamily: fonts.bold,
    fontSize: 34,
    lineHeight: 42,
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
  },
  text: {
    marginTop: 4,
    color: colors.text,
    fontFamily: fonts.medium,
    fontSize: 18,
    lineHeight: 26,
    textAlign: 'center',
  },
  depth: {
    marginTop: 6,
    color: colors.textMuted,
    fontFamily: fonts.medium,
    fontSize: 15,
    lineHeight: 20,
  },
});
