import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Chessboard } from 'react-native-chessboardjs';
import { giocoPieces } from '../assets/pieces/gioco';
import { legalTargets, Position, Side, sideToMove } from '../lib/puzzle';
import { colors, fonts } from '../theme';
import { MoveBadge } from './MoveBadge';
import { Piece, PieceType } from './Piece';

const pieces = Object.fromEntries(
  (Object.keys(giocoPieces) as PieceType[]).map((type) => [
    type,
    (props?: { size?: number }) => (
      <Piece type={type} size={props?.size ?? 0} />
    ),
  ]),
);

type BoardProps = {
  position: Position;
  orientation: Side;
  width: number;
  canMove: boolean;
  /** Marks the square of a move as right or wrong. */
  feedback?: { square: string; isCorrect: boolean } | null;
  hintSquare: string | null;
  /** Drawn as an arrow. */
  bestMove?: Position['lastMove'];
  /** Returns false if the piece should go back to its square. */
  onMove: (from: string, to: string) => boolean;
};

export function Board(props: BoardProps) {
  const {
    position,
    orientation,
    width,
    canMove,
    feedback,
    hintSquare,
    bestMove,
    onMove,
  } = props;
  const { fen, lastMove } = position;

  // A selection only counts for the position it was made in.
  const [selection, setSelection] = useState<{
    square: string;
    fen: string;
  } | null>(null);
  const selected = canMove && selection?.fen === fen ? selection.square : null;
  const targets = selected ? legalTargets(fen, selected) : [];

  const isMovable = (pieceType?: string) =>
    canMove && pieceType?.[0] === sideToMove(fen).charAt(0);

  function handleMove(from: string, to: string) {
    setSelection(null);
    return onMove(from, to);
  }

  function handleTap(square: string, pieceType?: string) {
    if (selected && targets.includes(square)) handleMove(selected, square);
    else if (isMovable(pieceType) && square !== selected)
      setSelection({ square, fen });
    else setSelection(null);
  }

  function highlightOf(square: string) {
    if (square === selected) return colors.selected;
    if (square === hintSquare) return colors.hint;
    if (square === lastMove?.from || square === lastMove?.to)
      return colors.lastMove;
    return null;
  }

  const lastFile = orientation === 'white' ? 'h' : 'a';
  const bottomRank = orientation === 'white' ? '1' : '8';

  return (
    <View
      style={{ width }}
      accessibilityLabel={`Chessboard, ${orientation} at the bottom`}
    >
      <Chessboard
        options={{
          id: 'puzzle',
          position: fen,
          pieces,
          boardWidth: width,
          boardOrientation: orientation,
          lightSquareStyle: { backgroundColor: colors.squareLight },
          darkSquareStyle: { backgroundColor: colors.squareDark },
          dropSquareStyle: { borderWidth: 3, borderColor: colors.dropTarget },
          animationDurationInMs: 200,
          allowDrawingArrows: false,
          arrows: bestMove
            ? [
                {
                  startSquare: bestMove.from,
                  endSquare: bestMove.to,
                  color: colors.bestMove,
                },
              ]
            : [],
          showNotation: false, // We draw our own, with the ranks on the right.
          canDragPiece: ({ piece }) => isMovable(piece.pieceType),
          onPieceDrag: ({ square }) => square && setSelection({ square, fen }),
          onPieceDragCancel: () => setSelection(null),
          onPieceDrop: ({ sourceSquare, targetSquare }) =>
            targetSquare !== null && handleMove(sourceSquare, targetSquare),
          onSquareClick: ({ square, piece }) =>
            handleTap(square, piece?.pieceType),
          squareRenderer: ({ square, piece }) => {
            const [file, rank] = square;
            const highlight = highlightOf(square);
            const isLight = (file.charCodeAt(0) + Number(rank)) % 2 === 1;
            const labelColor = {
              color: isLight ? colors.squareDark : colors.squareLight,
            };
            return (
              <View style={StyleSheet.absoluteFill}>
                {highlight && (
                  <View
                    style={[
                      StyleSheet.absoluteFill,
                      { backgroundColor: highlight },
                    ]}
                  />
                )}
                {file === lastFile && (
                  <Text
                    allowFontScaling={false}
                    style={[styles.label, styles.rank, labelColor]}
                  >
                    {rank}
                  </Text>
                )}
                {rank === bottomRank && (
                  <Text
                    allowFontScaling={false}
                    style={[styles.label, styles.file, labelColor]}
                  >
                    {file}
                  </Text>
                )}
                {targets.includes(square) && (
                  <View
                    style={piece ? styles.captureTarget : styles.moveTarget}
                  />
                )}
              </View>
            );
          },
        }}
      />
      {feedback && (
        <MoveBadge
          square={feedback.square}
          isCorrect={feedback.isCorrect}
          orientation={orientation}
          boardWidth={width}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  label: { position: 'absolute', fontFamily: fonts.bold, fontSize: 10 },
  rank: { top: 1, right: 3 },
  file: { bottom: 1, left: 3 },
  moveTarget: {
    position: 'absolute',
    top: '35%',
    left: '35%',
    width: '30%',
    height: '30%',
    borderRadius: 999,
    backgroundColor: colors.legalTarget,
  },
  captureTarget: {
    ...StyleSheet.absoluteFill,
    borderRadius: 999,
    borderWidth: 4,
    borderColor: colors.legalTarget,
  },
});
