import type { SQLiteDatabase } from 'expo-sqlite';
import type { Puzzle } from '../lib/puzzle';
import {
  Cycle,
  cycleAfter,
  CycleId,
  dailyPortion,
  daysLeft,
  isFirstCycleOver,
  nextStart,
  SET_SIZE,
} from '../lib/woodpecker';
import { countNotDownloaded, getStock, IS_UNUSED } from './stock';
import { inTransaction } from './transaction';

export type TrainingPuzzle = Puzzle & {
  /** It was played before, so it no longer changes the rating. */
  wasPlayed: boolean;
};

export type Training =
  | { status: 'rest'; next: CycleId; startsOn: Date }
  /** The next puzzles have to be downloaded first. */
  | { status: 'noStock' }
  /** Every puzzle there is was already part of a set. */
  | { status: 'noPuzzles' }
  | {
      status: 'training';
      cycle: CycleId;
      done: number;
      total: number;
      daysLeft: number;
      /** False once today's portion is done. The puzzles are then extra. */
      isDueToday: boolean;
      /** The next portion, in ascending difficulty. */
      puzzles: TrainingPuzzle[];
    };

export type Attempt = {
  puzzleId: string;
  finishedAt: Date;
  isSolved: boolean;
  /** 0 if the attempt does not count, for example after a tip. */
  ratingChange: number;
};

/** Finds out what to train now, by the rules in lib/woodpecker. */
export async function getTraining(
  db: SQLiteDatabase,
  now: Date,
): Promise<Training> {
  let latest = await getLatestCycle(db);
  if (latest && !latest.finishedAt && (await isOver(db, latest, now))) {
    // The break counts from the last day of training, not from today.
    await db.runAsync(
      `UPDATE cycles SET finished_at = (
         SELECT MAX(finished_at) FROM attempts WHERE cycle_id = cycles.id
       ) WHERE set_number = ? AND number = ?`,
      [latest.set, latest.number],
    );
    latest = await getLatestCycle(db);
  }

  let cycle: CycleId = latest ?? { set: 1, number: 1 };
  let startedAt = latest?.startedAt ?? null;
  if (latest?.finishedAt) {
    cycle = cycleAfter(latest);
    startedAt = null;
  }

  const { done, total } = await getProgress(db, cycle);
  if (done === total) return { status: 'noPuzzles' };
  if (latest?.finishedAt) {
    const startsOn = nextStart(latest.finishedAt);
    if (now < startsOn) return { status: 'rest', next: cycle, startsOn };
  }

  const days = daysLeft(cycle.number, startedAt, now);
  const remaining = total - done;
  const doneToday = await countDoneSince(db, cycle, startOfDay(now));
  const portion = dailyPortion(remaining, doneToday, days);
  const isDueToday = doneToday < portion;
  const limit = Math.min(isDueToday ? portion - doneToday : portion, remaining);
  // Can be fewer than the limit, or none, after a long time without a connection.
  const puzzles = await getPuzzles(db, cycle, limit);
  if (puzzles.length === 0) return { status: 'noStock' };
  return {
    status: 'training',
    cycle,
    done,
    total,
    daysLeft: days,
    isDueToday,
    puzzles,
  };
}

/** Saves a result. The first one starts the cycle, the last one finishes it. */
export async function saveAttempt(
  db: SQLiteDatabase,
  cycle: CycleId,
  attempt: Attempt,
): Promise<void> {
  const finishedAt = attempt.finishedAt.getTime();
  await inTransaction(db, async () => {
    await db.runAsync(
      `INSERT INTO cycles (set_number, number, started_at) VALUES (?, ?, ?)
       ON CONFLICT (set_number, number) DO NOTHING`,
      [cycle.set, cycle.number, finishedAt],
    );
    await db.runAsync(
      `INSERT INTO attempts
         (cycle_id, puzzle_id, finished_at, is_solved, rating_change)
       SELECT id, ?, ?, ?, ? FROM cycles WHERE set_number = ? AND number = ?`,
      [
        attempt.puzzleId,
        finishedAt,
        attempt.isSolved ? 1 : 0,
        attempt.ratingChange,
        cycle.set,
        cycle.number,
      ],
    );
    const { done, total } = await getProgress(db, cycle);
    if (done === total) {
      await db.runAsync(
        'UPDATE cycles SET finished_at = ? WHERE set_number = ? AND number = ?',
        [finishedAt, cycle.set, cycle.number],
      );
    }
  });
}

async function isOver(
  db: SQLiteDatabase,
  cycle: Cycle,
  now: Date,
): Promise<boolean> {
  if (isFirstCycleOver(cycle, now)) return true;
  // A batch can contain puzzles that were already played, so that none are left.
  const { done, total } = await getProgress(db, cycle);
  return done === total;
}

async function getLatestCycle(db: SQLiteDatabase): Promise<Cycle | null> {
  const row = await db.getFirstAsync<{
    set_number: number;
    number: number;
    started_at: number;
    finished_at: number | null;
  }>('SELECT * FROM cycles ORDER BY set_number DESC, number DESC LIMIT 1');
  if (!row) return null;
  return {
    set: row.set_number,
    number: row.number,
    startedAt: new Date(row.started_at),
    finishedAt: row.finished_at === null ? null : new Date(row.finished_at),
  };
}

async function getProgress(
  db: SQLiteDatabase,
  { set, number }: CycleId,
): Promise<{ done: number; total: number }> {
  const done = await count(db, PUZZLES_IN_CYCLE, [set, number]);
  if (number > 1) {
    // What was played before is the set. New puzzles of the player join it.
    const played = await count(db, PUZZLES_IN_SET, [set]);
    return { done, total: played + (await count(db, NEW_OWN_PUZZLES, [])) };
  }
  // What is not downloaded yet counts too. Otherwise a set would end too early
  // after a long time without a connection.
  const stock = await getStock(db);
  const available = done + stock.unused + countNotDownloaded(stock);
  // Never below what is done, in case the set size is lowered later.
  return { done, total: Math.max(Math.min(available, SET_SIZE), done) };
}

function countDoneSince(
  db: SQLiteDatabase,
  { set, number }: CycleId,
  since: Date,
): Promise<number> {
  return count(db, `${PUZZLES_IN_CYCLE} AND attempts.finished_at >= ?`, [
    set,
    number,
    since.getTime(),
  ]);
}

async function count(
  db: SQLiteDatabase,
  sql: string,
  params: number[],
): Promise<number> {
  const row = await db.getFirstAsync<{ count: number }>(sql, params);
  return row?.count ?? 0;
}

/** The next puzzles of a cycle that were not played in it yet. */
async function getPuzzles(
  db: SQLiteDatabase,
  { set, number }: CycleId,
  limit: number,
): Promise<TrainingPuzzle[]> {
  const isFirst = number === 1;
  const isLeft = isFirst
    ? IS_UNUSED
    : `(${WAS_PLAYED_IN_SET} OR (is_own = 1 AND ${IS_UNUSED}))
       AND NOT ${WAS_PLAYED_IN_CYCLE}`;
  // The catalog is in ascending difficulty too, but starts over for every set.
  const rows = await db.getAllAsync<
    Pick<Puzzle, 'id' | 'fen'> & {
      rating: number;
      moves: string;
      variations: string;
      is_own: 0 | 1;
      was_played: 0 | 1;
    }
  >(
    `SELECT id, rating, fen, moves, variations, is_own, EXISTS (
       SELECT 1 FROM attempts WHERE attempts.puzzle_id = puzzles.id
     ) AS was_played
     FROM puzzles
     WHERE ${isLeft}
     ORDER BY ${isFirst ? 'position' : 'rating'}, id
     LIMIT ?`,
    isFirst ? [limit] : [set, set, number, limit],
  );
  return rows.map(
    ({ id, fen, rating, moves, variations, is_own, was_played }) => ({
      id,
      fen,
      rating: is_own ? null : rating,
      lines: [moves, ...(variations ? variations.split(',') : [])].map((line) =>
        line.split(' '),
      ),
      isOwn: is_own === 1,
      wasPlayed: was_played === 1,
    }),
  );
}

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

const PUZZLES_IN_CYCLE = `
  SELECT COUNT(DISTINCT attempts.puzzle_id) AS count
  FROM attempts JOIN cycles ON cycles.id = attempts.cycle_id
  WHERE cycles.set_number = ? AND cycles.number = ?`;

const PUZZLES_IN_SET = `
  SELECT COUNT(DISTINCT attempts.puzzle_id) AS count
  FROM attempts JOIN cycles ON cycles.id = attempts.cycle_id
  WHERE cycles.set_number = ?`;

const NEW_OWN_PUZZLES = `
  SELECT COUNT(*) AS count FROM puzzles WHERE is_own = 1 AND ${IS_UNUSED}`;

const WAS_PLAYED_IN_SET = `EXISTS (
  SELECT 1 FROM attempts JOIN cycles ON cycles.id = attempts.cycle_id
  WHERE attempts.puzzle_id = puzzles.id AND cycles.set_number = ?
)`;

const WAS_PLAYED_IN_CYCLE = `EXISTS (
  SELECT 1 FROM attempts JOIN cycles ON cycles.id = attempts.cycle_id
  WHERE attempts.puzzle_id = puzzles.id
    AND cycles.set_number = ? AND cycles.number = ?
)`;
