import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Lines, sharedLength } from '../../lib/lines';
import { positionAfter } from '../../lib/puzzle';
import { nameMoves } from '../../lib/uci';
import { colors, fonts } from '../../theme';

type LineListProps = {
  fen: string;
  lines: Lines;
  /** The moves that led to the position on the board. */
  played: string[];
  /** Called with a line, and how many of its moves to show. */
  onSelect: (line: string[], length: number) => void;
};

/** The main line, then every variation from the move where it starts. */
export function LineList({ fen, lines, played, onSelect }: LineListProps) {
  return (
    <View style={styles.list}>
      {lines.map((line, index) => {
        const start = sharedLength(lines, index);
        const before = line.slice(0, start);
        const after = nameMoves(
          positionAfter(fen, before).fen,
          line.slice(start),
        );
        return (
          <View key={line.join(' ')} style={styles.row}>
            {index > 0 && (
              <MaterialIcons
                name="subdirectory-arrow-right"
                size={20}
                color={colors.textMuted}
                style={styles.arrow}
                accessibilityLabel="Variation"
              />
            )}
            <View style={styles.moves}>
              {after.map((name, i) => {
                const length = start + i + 1;
                const isShown =
                  played.length === length &&
                  played.every((move, k) => line[k] === move);
                return (
                  <Pressable
                    key={length}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isShown }}
                    onPress={() => onSelect(line, length)}
                    style={({ pressed }) => [
                      styles.move,
                      (pressed || isShown) && styles.shown,
                    ]}
                  >
                    <Text style={[styles.name, index > 0 && styles.variation]}>
                      {name}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { alignSelf: 'stretch', gap: 4 },
  row: { flexDirection: 'row' },
  arrow: { marginTop: 10, marginRight: 2 },
  moves: { flex: 1, flexDirection: 'row', flexWrap: 'wrap' },
  move: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: 7,
    borderRadius: 12,
  },
  shown: { backgroundColor: colors.selectedTool },
  name: {
    color: colors.text,
    fontFamily: fonts.bold,
    fontSize: 19,
    lineHeight: 26,
  },
  variation: { fontFamily: fonts.medium, fontSize: 17 },
});
