// Adds puzzles to the catalog from the Lichess open database (CC0).
// Existing batches are never changed, because apps already downloaded them.
// Usage: npm run puzzles -- path/to/lichess_db_puzzle.csv.zst
import { Chess } from 'chess.js';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { readPuzzles } from './lichess.mjs';

// Must match src/lib/catalog.ts and src/lib/woodpecker.ts.
const BATCH_SIZE = 50;
const SET_SIZE = 250;

const MIN_RATING = 2200;
const MAX_RATING = 2799;
const RATING_STEP = 100;

const FOLDER = 'puzzles';
const INDEX_FILE = `${FOLDER}/index.json`;

function isGood(puzzle) {
  return (
    puzzle.rating >= MIN_RATING &&
    puzzle.rating <= MAX_RATING &&
    puzzle.deviation <= 90 &&
    puzzle.popularity >= 90 &&
    puzzle.plays >= 500
  );
}

/** Takes equally many puzzles from every rating step, the most popular first. */
function choose(puzzles) {
  const sorted = puzzles.toSorted(
    (a, b) => b.popularity - a.popularity || b.plays - a.plays,
  );
  const steps = Math.ceil((MAX_RATING - MIN_RATING) / RATING_STEP);
  const perStep = Math.floor(SET_SIZE / steps);
  const counts = new Map();
  const chosen = [];
  const others = [];
  for (const puzzle of sorted) {
    const step = Math.floor(puzzle.rating / RATING_STEP);
    const count = counts.get(step) ?? 0;
    counts.set(step, count + 1);
    (count < perStep ? chosen : others).push(puzzle);
  }
  return [...chosen, ...others.slice(0, SET_SIZE - chosen.length)].sort(
    (a, b) => a.rating - b.rating || (a.id < b.id ? -1 : 1),
  );
}

/** Throws if a move is illegal. */
function checkMoves({ id, fen, moves }) {
  const list = moves.split(' ');
  if (list.length % 2 !== 0) throw new Error(`${id}: the player must end`);
  const chess = new Chess(fen);
  for (const move of list) {
    chess.move({
      from: move.slice(0, 2),
      to: move.slice(2, 4),
      promotion: move[4],
    });
  }
}

const batchFile = (batch) => `${FOLDER}/${batch}.json`;
const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));

/** One puzzle per line, which keeps the file small and changes readable. */
function toJson(puzzles) {
  const lines = puzzles.map(
    ({ id, rating, fen, moves }) =>
      `  ${JSON.stringify({ id, rating, fen, moves })}`,
  );
  return `[\n${lines.join(',\n')}\n]\n`;
}

const source = process.argv[2];
if (!source) {
  console.error('Usage: npm run puzzles -- path/to/lichess_db_puzzle.csv.zst');
  process.exit(1);
}

mkdirSync(FOLDER, { recursive: true });
let batches = existsSync(INDEX_FILE) ? readJson(INDEX_FILE).batches : 0;
const usedIds = new Set();
for (let batch = 1; batch <= batches; batch++) {
  for (const { id } of readJson(batchFile(batch))) usedIds.add(id);
}

let left = [];
for (const puzzle of readPuzzles(source)) {
  if (isGood(puzzle) && !usedIds.has(puzzle.id)) left.push(puzzle);
}

// Set by set, so that the difficulty goes up within every set.
while (left.length >= SET_SIZE) {
  const set = choose(left);
  set.forEach(checkMoves);
  for (let start = 0; start < SET_SIZE; start += BATCH_SIZE) {
    batches++;
    writeFileSync(
      batchFile(batches),
      toJson(set.slice(start, start + BATCH_SIZE)),
    );
  }
  const chosenIds = new Set(set.map((puzzle) => puzzle.id));
  left = left.filter((puzzle) => !chosenIds.has(puzzle.id));
}
// Last, so the index never lists a batch that is missing.
writeFileSync(INDEX_FILE, `${JSON.stringify({ batches })}\n`);
console.log(`${FOLDER}: ${batches} batches, ${batches * BATCH_SIZE} puzzles`);
