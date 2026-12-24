/** The most puzzles in one set. */
export const SET_SIZE = 250;

/** How many days each cycle should take. */
const TARGET_DAYS = [28, 14, 7, 4, 2, 1, 1];

const DAY_MS = 24 * 60 * 60 * 1000;

/** One round of solving a set. Sets and cycles are counted from 1. */
export type CycleId = { set: number; number: number };

export type Cycle = CycleId & {
  startedAt: Date;
  /** Null while there are puzzles left in this cycle. */
  finishedAt: Date | null;
};

/** Counts calendar days in local time, also when the clocks change. */
export function dayNumber(date: Date): number {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS;
}

/** The days left for a cycle, including today. Never less than 1. */
export function daysLeft(
  cycleNumber: number,
  startedAt: Date | null,
  now: Date,
): number {
  const daysUsed = startedAt ? dayNumber(now) - dayNumber(startedAt) : 0;
  return Math.max(TARGET_DAYS[cycleNumber - 1] - daysUsed, 1);
}

/**
 * The first cycle ends after four weeks, and what you solved by then is your
 * set. Later cycles always go through the whole set, even if they take longer.
 */
export function isFirstCycleOver(cycle: Cycle, now: Date): boolean {
  const daysUsed = dayNumber(now) - dayNumber(cycle.startedAt);
  return cycle.number === 1 && daysUsed >= TARGET_DAYS[0];
}

/** Done after cycle 7, or after cycle 6 if it took only one day. */
export function isSetComplete(cycle: Cycle): boolean {
  if (!cycle.finishedAt) return false;
  if (cycle.number >= TARGET_DAYS.length) return true;
  return (
    TARGET_DAYS[cycle.number - 1] === 1 &&
    dayNumber(cycle.finishedAt) === dayNumber(cycle.startedAt)
  );
}

/**
 * The day a finished cycle ended, as a day number. A first cycle that ran out of
 * time ends after its four weeks, even if the last puzzle was days before that.
 */
export function lastTrainingDay(
  { number, startedAt }: Cycle,
  finishedAt: Date,
  puzzlesPlayed: number,
): number {
  const lastPlayed = dayNumber(finishedAt);
  if (number > 1 || puzzlesPlayed >= SET_SIZE) return lastPlayed;
  return Math.max(lastPlayed, dayNumber(startedAt) + TARGET_DAYS[0] - 1);
}

export function cycleAfter(cycle: Cycle): CycleId {
  return isSetComplete(cycle)
    ? { set: cycle.set + 1, number: 1 }
    : { set: cycle.set, number: cycle.number + 1 };
}

/** The day after a cycle is off, so the next one starts a day later. */
export function nextStart(finishedAt: Date): Date {
  return new Date(
    finishedAt.getFullYear(),
    finishedAt.getMonth(),
    finishedAt.getDate() + 2,
  );
}

/** How many puzzles to solve today to finish the cycle in time. */
export function dailyPortion(
  remaining: number,
  doneToday: number,
  days: number,
): number {
  return Math.ceil((remaining + doneToday) / days);
}
