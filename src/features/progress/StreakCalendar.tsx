import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { IconButton } from '../../components/IconButton';
import type { Streak } from '../../db/progress';
import { firstDay } from '../../lib/streak';
import { dayNumber } from '../../lib/woodpecker';
import { colors, fonts } from '../../theme';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
// Enough for every month, so the sheet keeps its height.
const WEEKS = [0, 1, 2, 3, 4, 5];

type DayKind = 'solved' | 'rest' | null;

/** One month at a time. Days in a row are joined to a band. */
export function StreakCalendar({ streak }: { streak: Streak }) {
  const { solved, rest, today } = streak;
  const [monthsBack, setMonthsBack] = useState(0);

  const year = today.getFullYear();
  const first = new Date(year, today.getMonth() - monthsBack, 1);
  const firstNumber = dayNumber(first);
  const dayCount = new Date(
    first.getFullYear(),
    first.getMonth() + 1,
    0,
  ).getDate();
  // getDay starts with Sunday, the calendar with Monday.
  const emptyCells = (first.getDay() + 6) % 7;
  const todayNumber = dayNumber(today);

  const hasEarlier = (firstDay(solved) ?? todayNumber) < firstNumber;
  const month = first.toLocaleDateString('en', {
    month: 'long',
    year: 'numeric',
  });

  function kindOf(date: number): DayKind {
    const day = firstNumber + date - 1;
    if (date < 1 || date > dayCount || day > todayNumber) return null;
    if (solved.has(day)) return 'solved';
    return rest.has(day) ? 'rest' : null;
  }

  const dates = Array.from({ length: dayCount }, (_, index) => index + 1);
  const solvedCount = dates.filter((date) => kindOf(date) === 'solved').length;

  return (
    <View style={styles.calendar}>
      <View style={styles.header}>
        <Text style={styles.month} accessibilityLiveRegion="polite">
          {month}
        </Text>
        <View style={styles.arrows}>
          <IconButton
            icon="chevron-left"
            color={colors.text}
            label="Earlier month"
            onPress={
              hasEarlier ? () => setMonthsBack(monthsBack + 1) : undefined
            }
          />
          <IconButton
            icon="chevron-right"
            color={colors.text}
            label="Later month"
            onPress={
              monthsBack > 0 ? () => setMonthsBack(monthsBack - 1) : undefined
            }
          />
        </View>
      </View>

      <View
        accessible
        accessibilityLabel={`${month}: puzzles solved on ${solvedCount} of ${dayCount} days`}
      >
        <View style={styles.week}>
          {WEEKDAYS.map((weekday) => (
            <Text key={weekday} style={styles.weekday}>
              {weekday}
            </Text>
          ))}
        </View>
        {WEEKS.map((week) => (
          <View key={week} style={styles.week}>
            {WEEKDAYS.map((weekday, column) => {
              const date = week * 7 + column - emptyCells + 1;
              if (date < 1 || date > dayCount) {
                return <View key={weekday} style={styles.day} />;
              }
              return (
                <Day
                  key={weekday}
                  date={date}
                  kind={kindOf(date)}
                  isToday={firstNumber + date - 1 === todayNumber}
                  joinsPrevious={column > 0 && kindOf(date - 1) !== null}
                  joinsNext={column < 6 && kindOf(date + 1) !== null}
                />
              );
            })}
          </View>
        ))}
      </View>

      {rest.size > 0 && (
        <View style={styles.legend}>
          <LegendItem color={colors.streakSolved} label="Solved" />
          <LegendItem color={colors.streakRest} label="Rest day" />
        </View>
      )}
    </View>
  );
}

type DayProps = {
  date: number;
  kind: DayKind;
  isToday: boolean;
  joinsPrevious: boolean;
  joinsNext: boolean;
};

function Day({ date, kind, isToday, joinsPrevious, joinsNext }: DayProps) {
  return (
    <View
      style={[
        styles.day,
        kind === 'solved' && styles.solved,
        kind === 'rest' && styles.rest,
        kind && joinsPrevious && styles.joinsPrevious,
        kind && joinsNext && styles.joinsNext,
      ]}
    >
      <Text
        style={[
          styles.date,
          kind === 'solved' && styles.dateSolved,
          kind === 'rest' && styles.dateRest,
          isToday && styles.dateToday,
        ]}
      >
        {date}
      </Text>
    </View>
  );
}

function LegendItem({ color, label }: { color: string; label: string }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.swatch, { backgroundColor: color }]} />
      <Text style={styles.legendLabel}>{label}</Text>
    </View>
  );
}

const DAY_HEIGHT = 34;

const styles = StyleSheet.create({
  calendar: { marginTop: 8, paddingHorizontal: 20 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginRight: -12,
  },
  month: {
    color: colors.text,
    fontFamily: fonts.bold,
    fontSize: 18,
    lineHeight: 24,
  },
  arrows: { flexDirection: 'row' },
  week: { flexDirection: 'row', marginBottom: 6 },
  weekday: {
    flex: 1,
    color: colors.textMuted,
    fontFamily: fonts.medium,
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
  },
  day: {
    flex: 1,
    height: DAY_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: DAY_HEIGHT / 2,
  },
  solved: { backgroundColor: colors.streakSolved },
  rest: { backgroundColor: colors.streakRest },
  joinsPrevious: { borderTopLeftRadius: 0, borderBottomLeftRadius: 0 },
  joinsNext: { borderTopRightRadius: 0, borderBottomRightRadius: 0 },
  date: {
    color: colors.textMuted,
    fontFamily: fonts.medium,
    fontSize: 15,
    lineHeight: 20,
    fontVariant: ['tabular-nums'],
  },
  dateSolved: { color: colors.onStreakSolved, fontFamily: fonts.bold },
  dateRest: { color: colors.onStreakRest },
  dateToday: { fontFamily: fonts.bold, textDecorationLine: 'underline' },
  legend: { flexDirection: 'row', gap: 20, marginTop: 8 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  swatch: { width: 14, height: 14, borderRadius: 7 },
  legendLabel: {
    color: colors.textMuted,
    fontFamily: fonts.medium,
    fontSize: 14,
    lineHeight: 20,
  },
});
