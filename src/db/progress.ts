import type { SQLiteDatabase } from 'expo-sqlite';
import { START_RATING } from '../lib/elo';
import { countStreak, PlayedCycle, restDays } from '../lib/streak';
import { dayNumber } from '../lib/woodpecker';

export type Statistics = {
  /** Every solved puzzle, also if it was solved in an earlier cycle. */
  solved: number;
  /** Solved the first time it was played, without a mistake or a tip. */
  solvedFirstTry: number;
  highestRating: number;
  cyclesFinished: number;
};

export type Streak = {
  current: number;
  longest: number;
  /** All days with a solved puzzle, not only those in a row. */
  daysSolved: number;
};

export type PlayerProgress = { statistics: Statistics; streak: Streak };

/** Calculated from the attempts, like the rating. */
export async function getPlayerProgress(
  db: SQLiteDatabase,
  now: Date,
): Promise<PlayerProgress> {
  return {
    statistics: await getStatistics(db),
    streak: await getStreak(db, now),
  };
}

async function getStatistics(db: SQLiteDatabase): Promise<Statistics> {
  // Only the first time a puzzle is played can raise the rating, and only
  // without a mistake or a tip.
  const row = await db.getFirstAsync<{
    solved: number;
    solved_first_try: number;
    highest_change: number;
    cycles_finished: number;
  }>(
    `SELECT
       COALESCE(SUM(is_solved), 0) AS solved,
       COALESCE(SUM(rating_change > 0), 0) AS solved_first_try,
       MAX(COALESCE(MAX(total_change), 0), 0) AS highest_change,
       (SELECT COUNT(*) FROM cycles WHERE finished_at IS NOT NULL)
         AS cycles_finished
     FROM (
       SELECT is_solved, rating_change,
         SUM(rating_change) OVER (ORDER BY id) AS total_change
       FROM attempts
     )`,
  );
  return {
    solved: row?.solved ?? 0,
    solvedFirstTry: row?.solved_first_try ?? 0,
    highestRating: START_RATING + (row?.highest_change ?? 0),
    cyclesFinished: row?.cycles_finished ?? 0,
  };
}

async function getStreak(db: SQLiteDatabase, now: Date): Promise<Streak> {
  const attempts = await db.getAllAsync<{ finished_at: number }>(
    'SELECT finished_at FROM attempts WHERE is_solved = 1',
  );
  // Not in SQL, so that the days are the same as in lib/woodpecker.
  const solved = new Set(
    attempts.map(({ finished_at }) => dayNumber(new Date(finished_at))),
  );
  const rest = restDays(await getCycles(db));
  return {
    ...countStreak({ solved, rest }, dayNumber(now)),
    daysSolved: solved.size,
  };
}

async function getCycles(db: SQLiteDatabase): Promise<PlayedCycle[]> {
  const rows = await db.getAllAsync<{
    set_number: number;
    number: number;
    started_at: number;
    finished_at: number | null;
    puzzles_played: number;
  }>(
    `SELECT *, (
       SELECT COUNT(DISTINCT puzzle_id) FROM attempts
       WHERE attempts.cycle_id = cycles.id
     ) AS puzzles_played
     FROM cycles ORDER BY set_number, number`,
  );
  return rows.map((row) => ({
    set: row.set_number,
    number: row.number,
    startedAt: new Date(row.started_at),
    finishedAt: row.finished_at === null ? null : new Date(row.finished_at),
    puzzlesPlayed: row.puzzles_played,
  }));
}
