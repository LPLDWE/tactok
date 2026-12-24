import { StyleSheet, View } from 'react-native';
import { colors } from '../theme';

const BAR_WIDTH = 4;
const LOWEST = 6;
const STEP = 3;

/** Like signal bars: the higher the level, the more bars are filled. */
export function DifficultyBars({ level }: { level: number }) {
  return (
    <View style={styles.bars}>
      {colors.difficulty.map((_, index) => (
        <View
          key={index}
          style={[
            styles.bar,
            { height: LOWEST + index * STEP },
            index < level && { backgroundColor: colors.difficulty[level - 1] },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  bars: { flexDirection: 'row', alignItems: 'flex-end', gap: 2 },
  bar: {
    width: BAR_WIDTH,
    borderRadius: BAR_WIDTH / 2,
    backgroundColor: colors.border,
  },
});
