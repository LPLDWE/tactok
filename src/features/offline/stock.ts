import type { SQLiteDatabase } from 'expo-sqlite';
import { getStock, saveBatch, saveBatchCount } from '../../db/stock';
import { STOCK_SIZE } from '../../lib/catalog';
import { fetchBatch, fetchBatchCount } from './catalogApi';

let filling: Promise<void> | null = null;

/**
 * Downloads batches until enough new puzzles are on the device. Does nothing if
 * there are enough, so it can be called often. Fails without a connection.
 */
export function fillStock(db: SQLiteDatabase): Promise<void> {
  // Calls during a download share it, instead of loading the same batch again.
  filling ??= fill(db).finally(() => {
    filling = null;
  });
  return filling;
}

/** Downloads one more batch. False if there are no more puzzles online. */
export async function downloadBatch(db: SQLiteDatabase): Promise<boolean> {
  // If the refill failed, this download will say so itself.
  await filling?.catch(() => undefined);
  return downloadNext(db);
}

async function fill(db: SQLiteDatabase): Promise<void> {
  while ((await getStock(db)).unused < STOCK_SIZE) {
    if (!(await downloadNext(db))) return;
  }
}

async function downloadNext(db: SQLiteDatabase): Promise<boolean> {
  const { nextBatch, batchCount } = await getStock(db);
  if (nextBatch > batchCount) {
    // Everything known is here, but new batches may have been published.
    const latest = await fetchBatchCount();
    await saveBatchCount(db, latest);
    if (nextBatch > latest) return false;
  }
  await saveBatch(db, nextBatch, await fetchBatch(nextBatch));
  return true;
}
