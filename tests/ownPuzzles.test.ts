import type { SQLiteDatabase } from 'expo-sqlite';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { migrate } from '../src/db/migrate';
import { saveOwnPuzzle } from '../src/db/ownPuzzles';
import { saveBatch } from '../src/db/stock';
import { getTraining, saveAttempt } from '../src/db/training';

const FEN = '3r2k1/5ppp/8/8/8/8/4Q3/4R1K1 w - - 0 1';
const LINES = [['e2e8', 'd8e8', 'e1e8'], ['e2d2']];

/** The part of expo-sqlite that the app uses, on top of the SQLite in Node. */
function openDatabase(): SQLiteDatabase {
  const db = new DatabaseSync(':memory:');
  const run = (sql: string, params: any = []) =>
    db.prepare(sql).run(...[params].flat());
  return {
    execAsync: async (sql: string) => db.exec(sql),
    runAsync: async (sql: string, params: any) => run(sql, params),
    getFirstAsync: async (sql: string, params: any = []) =>
      db.prepare(sql).get(...params) ?? null,
    getAllAsync: async (sql: string, params: any = []) =>
      db.prepare(sql).all(...params),
    prepareAsync: async (sql: string) => ({
      executeAsync: async (params: any) => run(sql, params),
      finalizeAsync: async () => {},
    }),
    withTransactionAsync: async (task: () => Promise<void>) => {
      db.exec('BEGIN');
      try {
        await task();
        db.exec('COMMIT');
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },
  } as unknown as SQLiteDatabase;
}

async function openTraining(db: SQLiteDatabase, now: Date) {
  const training = await getTraining(db, now);
  assert.equal(training.status, 'training');
  return training as Extract<typeof training, { status: 'training' }>;
}

function solve(puzzleId: string, finishedAt: Date) {
  return { puzzleId, finishedAt, isSolved: true, ratingChange: 0 };
}

async function openWithTwoPuzzles() {
  const db = openDatabase();
  await migrate(db);
  const puzzles = ['a', 'b'].map((id) => ({
    id,
    rating: 2200,
    fen: FEN,
    lines: LINES,
    isOwn: false,
  }));
  await saveBatch(db, 1, puzzles);
  return db;
}

test('shows an own puzzle first, without a rating', async () => {
  const db = await openWithTwoPuzzles();
  await saveOwnPuzzle(db, { fen: FEN, lines: LINES });
  const { puzzles } = await openTraining(db, new Date(2026, 0, 1));
  assert.equal(puzzles[0].isOwn, true);
  assert.equal(puzzles[0].rating, null);
  assert.deepEqual(puzzles[0].lines, LINES);
});

test('adds an own puzzle to a set that is already repeated', async () => {
  const db = await openWithTwoPuzzles();
  const first = { set: 1, number: 1 };
  await saveAttempt(db, first, solve('a', new Date(2026, 0, 1)));
  // The first cycle ends after four weeks, so the set is only puzzle a.
  const now = new Date(2026, 1, 10);
  assert.equal((await openTraining(db, now)).total, 1);

  await saveOwnPuzzle(db, { fen: FEN, lines: LINES });
  const training = await openTraining(db, now);
  assert.equal(training.cycle.number, 2);
  assert.equal(training.total, 2);

  const [own] = training.puzzles;
  assert.equal(own.isOwn, true);
  await saveAttempt(db, training.cycle, solve(own.id, now));
  const next = await openTraining(db, now);
  assert.deepEqual([next.done, next.total], [1, 2]);
  assert.deepEqual(
    next.puzzles.map(({ id }) => id),
    ['a'],
  );
});
