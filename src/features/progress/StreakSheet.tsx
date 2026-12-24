import { StyleSheet, Text, View } from 'react-native';
import { Sheet } from '../../components/Sheet';
import { StatList } from '../../components/StatList';
import { StreakFlame } from '../../components/StreakFlame';
import type { Streak } from '../../db/progress';
import { dayNumber } from '../../lib/woodpecker';
import { colors, fonts } from '../../theme';
import { StreakCalendar } from './StreakCalendar';

type StreakSheetProps = {
  isOpen: boolean;
  streak: Streak;
  onClose: () => void;
};

/** How long the streak is, and every day that belongs to it. */
export function StreakSheet({ isOpen, streak, onClose }: StreakSheetProps) {
  const { current, longest, solved } = streak;
  return (
    <Sheet isOpen={isOpen} title="Your streak" onClose={onClose}>
      <View style={styles.hero}>
        <View style={styles.message}>
          <View accessible>
            <Text style={styles.count}>{current}</Text>
            <Text style={styles.unit}>
              {current === 1 ? 'day' : 'days'} in a row
            </Text>
          </View>
          <Text style={styles.text}>{nextStep(streak)}</Text>
        </View>
        <StreakFlame size={128} isLit={current > 0} />
      </View>
      <StatList
        stats={[
          { label: 'Longest streak', value: days(longest) },
          { label: 'Days with a solved puzzle', value: solved.size },
        ]}
      />
      <StreakCalendar streak={streak} />
    </Sheet>
  );
}

function nextStep({ current, solved, rest, today }: Streak): string {
  const day = dayNumber(today);
  if (solved.has(day)) return 'Today is done. Come back tomorrow.';
  if (current === 0) return 'Solve a puzzle to start one.';
  if (rest.has(day)) return 'It is paused between two cycles.';
  return 'Solve a puzzle today to keep it.';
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
  text: {
    marginTop: 4,
    color: colors.textMuted,
    fontFamily: fonts.medium,
    fontSize: 16,
    lineHeight: 22,
  },
});
