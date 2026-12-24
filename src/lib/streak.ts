import { Cycle, dayNumber, lastTrainingDay } from './woodpecker';

/** How long a streak is paused after a cycle. */
const MAX_REST_DAYS = 7;

/** Both hold day numbers, see dayNumber. */
export type StreakDays = {
  /** Days with at least one solved puzzle. */
  solved: ReadonlySet<number>;
  /** Days off between two cycles. They neither extend nor end a streak. */
  rest: ReadonlySet<number>;
};

/** A cycle with the number of different puzzles that were played in it. */
export type PlayedCycle = Cycle & { puzzlesPlayed: number };

/** The days off after every finished cycle. Needs all cycles in order. */
export function restDays(cycles: PlayedCycle[]): Set<number> {
  const rest = new Set<number>();
  cycles.forEach((cycle, index) => {
    if (!cycle.finishedAt) return;
    const { finishedAt, puzzlesPlayed } = cycle;
    const last = lastTrainingDay(cycle, finishedAt, puzzlesPlayed);
    const next = cycles[index + 1];
    const nextStart = next ? dayNumber(next.startedAt) : Infinity;
    const end = Math.min(last + MAX_REST_DAYS, nextStart - 1);
    for (let day = last + 1; day <= end; day++) rest.add(day);
  });
  return rest;
}

/** Counts the solved days in a row, up to today and at best. */
export function countStreak(
  { solved, rest }: StreakDays,
  today: number,
): { current: number; longest: number } {
  let current = 0;
  let longest = 0;
  for (let day = firstDay(solved) ?? today; day <= today; day++) {
    if (solved.has(day)) current++;
    // Today is not over yet, so it cannot end a streak.
    else if (!rest.has(day) && day !== today) current = 0;
    longest = Math.max(longest, current);
  }
  return { current, longest };
}

export function firstDay(days: ReadonlySet<number>): number | null {
  let first: number | null = null;
  for (const day of days) if (first === null || day < first) first = day;
  return first;
}
