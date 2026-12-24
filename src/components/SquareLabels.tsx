import { StyleSheet, Text } from 'react-native';
import { Side } from '../lib/puzzle';
import { colors, fonts } from '../theme';

export function isLightSquare([file, rank]: string): boolean {
  return (file.charCodeAt(0) + Number(rank)) % 2 === 1;
}

type SquareLabelsProps = { square: string; orientation: Side };

/** The letter and the number at the edge of the board, with the ranks on the right. */
export function SquareLabels({ square, orientation }: SquareLabelsProps) {
  const [file, rank] = square;
  const color = isLightSquare(square) ? colors.squareDark : colors.squareLight;
  const isWhite = orientation === 'white';
  return (
    <>
      {file === (isWhite ? 'h' : 'a') && (
        <Text
          allowFontScaling={false}
          style={[styles.label, styles.rank, { color }]}
        >
          {rank}
        </Text>
      )}
      {rank === (isWhite ? '1' : '8') && (
        <Text
          allowFontScaling={false}
          style={[styles.label, styles.file, { color }]}
        >
          {file}
        </Text>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  label: { position: 'absolute', fontFamily: fonts.bold, fontSize: 10 },
  rank: { top: 1, right: 3 },
  file: { bottom: 1, left: 3 },
});
