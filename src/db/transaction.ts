import type { SQLiteDatabase } from 'expo-sqlite';

let last: Promise<void> = Promise.resolve();

/**
 * Runs transactions one after another. SQLite allows only one at a time, but a
 * download can finish at the same moment as a puzzle.
 */
export function inTransaction(
  db: SQLiteDatabase,
  task: () => Promise<void>,
): Promise<void> {
  const run = last.then(() => db.withTransactionAsync(task));
  last = run.catch(() => undefined);
  return run;
}
