import type { SQLiteDatabase } from 'expo-sqlite';
import firstBatch from '../../puzzles/1.json';
import catalogIndex from '../../puzzles/index.json';
import { parseBatch, parseBatchCount } from '../lib/catalog';
import { migrate } from './migrate';
import { getStock, saveBatch, saveBatchCount } from './stock';

/** Runs at every start, before the first screen is shown. */
export async function setUpDatabase(db: SQLiteDatabase): Promise<void> {
  await migrate(db);

  // The first batch comes with the app, so it works offline from the start.
  await saveBatchCount(db, parseBatchCount(catalogIndex));
  const { nextBatch } = await getStock(db);
  if (nextBatch === 1) await saveBatch(db, 1, parseBatch(firstBatch));
}
