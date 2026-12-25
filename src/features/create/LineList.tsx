import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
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
          <View key={line.slice(0, start + 1).join(' ')} style={styles.row}>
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
                // "24. Qh7+" is a number and a move, "Kf8" only a move.
                const [move, number] = name.split(' ').reverse();
                const isShown =
                  played.length === length &&
                  played.every((other, k) => line[k] === other);
                return (
                  <Animated.View key={length} entering={FadeIn.duration(220)}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityState={{ selected: isShown }}
                      onPress={() => onSelect(line, length)}
                      style={({ pressed }) => [
                        styles.move,
                        (pressed || isShown) && styles.shown,
                      ]}
                    >
                      <Text
                        style={[styles.name, index > 0 && styles.variation]}
                      >
                        {number && <Text style={styles.number}>{number} </Text>}
                        {move}
                      </Text>
                    </Pressable>
                  </Animated.View>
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
  list: {
    alignSelf: 'stretch',
    gap: 4,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 24,
    backgroundColor: colors.surface,
  },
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
  number: { color: colors.textMuted, fontFamily: fonts.medium },
  variation: { fontFamily: fonts.medium, fontSize: 17 },
});
