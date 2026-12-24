import type { SQLiteDatabase } from 'expo-sqlite';
import { BATCH_SIZE } from '../lib/catalog';
import type { Puzzle } from '../lib/puzzle';
import { inTransaction } from './transaction';

export type Stock = {
  /** Puzzles on this device that were not part of any set yet. */
  unused: number;
  nextBatch: number;
  /** As far as this device knows. There can be more online by now. */
  batchCount: number;
};

/** For queries on puzzles: not part of any set yet. */
export const IS_UNUSED = `NOT EXISTS (
  SELECT 1 FROM attempts
  WHERE attempts.puzzle_id = puzzles.id AND attempts.cycle_id IS NOT NULL
)`;

export async function getStock(db: SQLiteDatabase): Promise<Stock> {
  const row = await db.getFirstAsync<Stock>(
    `SELECT next_batch AS nextBatch, batch_count AS batchCount, (
       SELECT COUNT(*) FROM puzzles WHERE ${IS_UNUSED}
     ) AS unused
     FROM catalog`,
  );
  if (!row) throw new Error('The catalog table is empty');
  return row;
}

/** How many puzzles are not on this device yet. */
export function countNotDownloaded({ nextBatch, batchCount }: Stock): number {
  return (batchCount - nextBatch + 1) * BATCH_SIZE;
}

/** Batches are only ever added, so the highest number is the latest. */
export async function saveBatchCount(
  db: SQLiteDatabase,
  batchCount: number,
): Promise<void> {
  await db.runAsync(
    'UPDATE catalog SET batch_count = MAX(batch_count, ?)',
    batchCount,
  );
}

/** Saving the same batch twice does no harm. */
export async function saveBatch(
  db: SQLiteDatabase,
  batch: number,
  puzzles: Puzzle[],
): Promise<void> {
  // One transaction: much faster, and a batch is never saved halfway.
  await inTransaction(db, async () => {
    // Prepared once, so SQLite does not parse the SQL again for every puzzle.
    const statement = await db.prepareAsync(
      `INSERT INTO puzzles (id, position, rating, fen, moves)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT (id) DO UPDATE SET
         position = excluded.position, rating = excluded.rating,
         fen = excluded.fen, moves = excluded.moves`,
    );
    try {
      const start = (batch - 1) * BATCH_SIZE + 1;
      for (const [index, { id, rating, fen, lines }] of puzzles.entries()) {
        await statement.executeAsync([
          id,
          start + index,
          rating,
          fen,
          lines[0].join(' '),
        ]);
      }
    } finally {
      await statement.finalizeAsync();
    }
    await db.runAsync(
      `UPDATE catalog SET
         next_batch = MAX(next_batch, ?), batch_count = MAX(batch_count, ?)`,
      [batch + 1, batch],
    );
  });
}
