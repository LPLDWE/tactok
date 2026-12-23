import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { colors } from '../theme';

const GLYPHS: Record<string, string> = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };
const TEXT_STYLE = '\uFE0E'; // Stops Android from drawing the pawn as an emoji.

// Turns the piece placement of a FEN into 64 squares, a space is an empty one.
function parseSquares(fen: string) {
  const placement = fen.split(' ')[0].replaceAll('/', '');
  return [...placement.replace(/\d/g, (count) => ' '.repeat(Number(count)))];
}

type BoardProps = { fen: string; flipped: boolean };

export function Board({ fen, flipped }: BoardProps) {
  const { width, height } = useWindowDimensions();
  const size = Math.floor(Math.min(width - 24, height * 0.65) / 8);
  const squares = parseSquares(fen);
  if (flipped) squares.reverse();

  return (
    <View style={[styles.board, { width: size * 8 }]} accessibilityLabel="Chessboard">
      {squares.map((piece, index) => {
        const isLight = (Math.floor(index / 8) + index) % 2 === 0;
        const backgroundColor = isLight ? colors.squareLight : colors.squareDark;
        const color = piece === piece.toUpperCase() ? colors.whitePiece : colors.blackPiece;
        return (
          <View key={index} style={[styles.square, { width: size, height: size, backgroundColor }]}>
            {piece !== ' ' && (
              <Text allowFontScaling={false} style={{ color, fontSize: size * 0.8 }}>
                {GLYPHS[piece.toLowerCase()] + TEXT_STYLE}
              </Text>
            )}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  board: { flexDirection: 'row', flexWrap: 'wrap', borderRadius: 16, overflow: 'hidden' },
  square: { alignItems: 'center', justifyContent: 'center' },
});
