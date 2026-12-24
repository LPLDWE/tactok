import { Puzzle } from './puzzle';

/**
 * The catalog is one long list of puzzles, cut into numbered batches that are
 * downloaded in order. A published batch never changes, new ones are added at
 * the end.
 */
export const BATCH_SIZE = 50;

/** How many new puzzles should always be on the device. */
export const STOCK_SIZE = 50;

const FEN = /^[1-8pnbrqkPNBRQK/]+ [wb] (-|[KQkq]+) (-|[a-h][36]) \d+ \d+$/;
const MOVE = /^[a-h][1-8][a-h][1-8][qrbn]?$/;

/**
 * Checks a batch file. Downloaded JSON can contain anything, so TypeScript
 * alone cannot guarantee its shape.
 */
export function parseBatch(json: unknown): Puzzle[] {
  // The positions in the catalog are counted from full batches.
  if (!Array.isArray(json) || json.length !== BATCH_SIZE) {
    throw new Error(`Invalid batch: must be a list of ${BATCH_SIZE} puzzles`);
  }
  return json.map(parsePuzzle);
}

/** Checks the index file and returns how many batches there are. */
export function parseBatchCount(json: unknown): number {
  return asPositiveInteger(asObject(json, 'index').batches, 'batches');
}

function parsePuzzle(json: unknown): Puzzle {
  const puzzle = asObject(json, 'puzzle');
  const id = asText(puzzle.id, 'puzzle id');
  const fen = asText(puzzle.fen, `fen of ${id}`);
  if (!FEN.test(fen)) throw new Error(`Invalid batch: fen of ${id}`);

  const moves = asText(puzzle.moves, `moves of ${id}`).split(' ');
  // The opponent starts and the player ends, so the number is always even.
  if (moves.length % 2 !== 0 || !moves.every((move) => MOVE.test(move))) {
    throw new Error(`Invalid batch: moves of ${id}`);
  }
  return {
    id,
    rating: asPositiveInteger(puzzle.rating, `rating of ${id}`),
    fen,
    lines: [moves],
    isOwn: false,
  };
}

function asObject(value: unknown, name: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null) {
    throw new Error(`Invalid batch: ${name}`);
  }
  return value as Record<string, unknown>;
}

function asText(value: unknown, name: string): string {
  if (typeof value !== 'string' || value === '') {
    throw new Error(`Invalid batch: ${name}`);
  }
  return value;
}

function asPositiveInteger(value: unknown, name: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1) {
    throw new Error(`Invalid batch: ${name}`);
  }
  return value;
}
