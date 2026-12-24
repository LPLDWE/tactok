import type { SQLiteDatabase } from 'expo-sqlite';
import { inTransaction } from './transaction';

const DATABASE_VERSION = 6;

/**
 * Brings the database on this device up to date. Never change a released
 * version, add a new one below it instead.
 */
export async function migrate(db: SQLiteDatabase): Promise<void> {
  // Neither works inside a transaction. Foreign keys are off by default and
  // have to be turned on for every connection.
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

  const row = await db.getFirstAsync<{ user_version: number }>(
    'PRAGMA user_version',
  );
  const version = row?.user_version ?? 0;
  if (version >= DATABASE_VERSION) return;

  await inTransaction(db, async () => {
    if (version < 1) await db.execAsync(VERSION_1);
    if (version < 2) await db.execAsync(VERSION_2);
    if (version < 3) await db.execAsync(VERSION_3);
    if (version < 4) await db.execAsync(VERSION_4);
    if (version < 5) await db.execAsync(VERSION_5);
    if (version < 6) await db.execAsync(VERSION_6);
    await db.execAsync(`PRAGMA user_version = ${DATABASE_VERSION}`);
  });
}

// moves: separated by spaces, because SQLite has no lists.
// attempts: one row per played puzzle. finished_at is in milliseconds.
const VERSION_1 = `
  CREATE TABLE packs (
    id TEXT PRIMARY KEY NOT NULL,
    version INTEGER NOT NULL,
    title TEXT NOT NULL
  ) STRICT;

  CREATE TABLE puzzles (
    id TEXT PRIMARY KEY NOT NULL,
    pack_id TEXT NOT NULL REFERENCES packs (id),
    rating INTEGER NOT NULL,
    fen TEXT NOT NULL,
    moves TEXT NOT NULL
  ) STRICT;

  CREATE TABLE attempts (
    id INTEGER PRIMARY KEY,
    puzzle_id TEXT NOT NULL REFERENCES puzzles (id),
    finished_at INTEGER NOT NULL,
    is_solved INTEGER NOT NULL CHECK (is_solved IN (0, 1)),
    rating_change INTEGER NOT NULL
  ) STRICT;

  CREATE INDEX puzzles_by_rating ON puzzles (rating, id);
  CREATE INDEX attempts_by_puzzle ON attempts (puzzle_id, is_solved);
`;

// cycles: finished_at is empty while a cycle is running. The puzzles played in
// cycle 1 are the set, so there is no extra table for it.
const VERSION_2 = `
  CREATE TABLE cycles (
    id INTEGER PRIMARY KEY,
    set_number INTEGER NOT NULL,
    number INTEGER NOT NULL,
    started_at INTEGER NOT NULL,
    finished_at INTEGER,
    UNIQUE (set_number, number)
  ) STRICT;

  ALTER TABLE attempts ADD COLUMN cycle_id INTEGER REFERENCES cycles (id);

  CREATE INDEX attempts_by_cycle ON attempts (cycle_id, puzzle_id);
`;

// installed_at: a set only takes puzzles from packs that were there when it
// started. Packs from before this version count as always installed.
const VERSION_3 = `
  ALTER TABLE packs ADD COLUMN installed_at INTEGER NOT NULL DEFAULT 0;
`;

// One catalog instead of packs. position: the place in the catalog, 0 for played
// puzzles from an old pack. Unplayed ones are downloaded again, in order.
// catalog: always one row. batch_count is what was online at the last check.
const VERSION_4 = `
  DELETE FROM puzzles WHERE NOT EXISTS (
    SELECT 1 FROM attempts WHERE attempts.puzzle_id = puzzles.id
  );
  ALTER TABLE puzzles DROP COLUMN pack_id;
  ALTER TABLE puzzles ADD COLUMN position INTEGER NOT NULL DEFAULT 0;
  DROP TABLE packs;

  CREATE TABLE catalog (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    next_batch INTEGER NOT NULL,
    batch_count INTEGER NOT NULL
  ) STRICT;
  INSERT INTO catalog (id, next_batch, batch_count) VALUES (1, 1, 1);

  CREATE INDEX puzzles_by_position ON puzzles (position);
`;

// is_own: added by the player. These have the position and the rating 0, so they
// come before all others.
const VERSION_5 = `
  ALTER TABLE puzzles ADD COLUMN
    is_own INTEGER NOT NULL DEFAULT 0 CHECK (is_own IN (0, 1));
`;

// variations: other solutions next to moves, separated by commas. Each one is
// complete, from the first move on.
const VERSION_6 = `
  ALTER TABLE puzzles ADD COLUMN variations TEXT NOT NULL DEFAULT '';
`;
