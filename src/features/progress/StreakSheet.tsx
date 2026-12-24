import { StyleSheet, Text, View } from 'react-native';
import { Sheet } from '../../components/Sheet';
import { StatList } from '../../components/StatList';
import { StreakFlame } from '../../components/StreakFlame';
import type { Streak } from '../../db/progress';
import { colors, fonts } from '../../theme';

type StreakSheetProps = {
  isOpen: boolean;
  streak: Streak;
  onClose: () => void;
};

/** How long the streak is now, and what the player has reached so far. */
export function StreakSheet({ isOpen, streak, onClose }: StreakSheetProps) {
  const { current, longest, daysSolved } = streak;
  return (
    <Sheet isOpen={isOpen} title="Your streak" onClose={onClose}>
      <View style={styles.hero}>
        <View style={styles.message} accessible>
          <Text style={styles.count}>{current}</Text>
          <Text style={styles.unit}>
            {current === 1 ? 'day' : 'days'} in a row
          </Text>
        </View>
        <StreakFlame size={128} isLit={current > 0} />
      </View>
      <StatList
        stats={[
          { label: 'Longest streak', value: days(longest) },
          { label: 'Days with a solved puzzle', value: daysSolved },
        ]}
      />
    </Sheet>
  );
}

function days(count: number): string {
  return `${count} ${count === 1 ? 'day' : 'days'}`;
}

const styles = StyleSheet.create({
  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingTop: 4,
    paddingBottom: 12,
    paddingHorizontal: 20,
  },
  message: { flex: 1 },
  count: {
    color: colors.text,
    fontFamily: fonts.bold,
    fontSize: 72,
    lineHeight: 78,
    fontVariant: ['tabular-nums'],
  },
  unit: {
    color: colors.text,
    fontFamily: fonts.bold,
    fontSize: 20,
    lineHeight: 26,
  },
});
