import type { SQLiteDatabase } from 'expo-sqlite';
import type { Puzzle } from '../lib/puzzle';

/** Adds a puzzle of the player. It joins the set that is trained right now. */
export async function saveOwnPuzzle(
  db: SQLiteDatabase,
  { fen, moves }: Pick<Puzzle, 'fen' | 'moves'>,
): Promise<void> {
  await db.runAsync(
    `INSERT INTO puzzles (id, position, rating, fen, moves, is_own)
     VALUES (?, 0, 0, ?, ?, 1)`,
    [`own-${Date.now()}`, fen, moves.join(' ')],
  );
}
