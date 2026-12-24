import type { SQLiteDatabase } from 'expo-sqlite';
import { START_RATING } from '../lib/elo';

/** Calculated from the attempts, so the two can never contradict each other. */
export async function getRating(db: SQLiteDatabase): Promise<number> {
  const row = await db.getFirstAsync<{ change: number }>(
    'SELECT COALESCE(SUM(rating_change), 0) AS change FROM attempts',
  );
  return START_RATING + (row?.change ?? 0);
}
