import { Buffer } from 'node:buffer';
import { closeSync, openSync, readSync } from 'node:fs';
import { zstdDecompressSync } from 'node:zlib';

const SKIPPABLE_FRAME = 0x184d2a50;
const HEADER_SIZE = 12;

/**
 * Reads the puzzles from lichess_db_puzzle.csv.zst. The file consists of blocks,
 * and a small header before each one says how long it is. The beginning of the
 * file is enough: a block that is cut off at the end is ignored.
 */
export function* readPuzzles(path) {
  const file = openSync(path, 'r');
  try {
    let offset = 0;
    let rest = '';
    for (;;) {
      const header = readBytes(file, offset, HEADER_SIZE);
      if (!header) return;
      if (header.readUInt32LE(0) !== SKIPPABLE_FRAME) {
        throw new Error('Unexpected file format');
      }
      const size = header.readUInt32LE(8);
      const block = readBytes(file, offset + HEADER_SIZE, size);
      if (!block) return;
      offset += HEADER_SIZE + size;

      // A block can end in the middle of a line.
      const lines = (rest + zstdDecompressSync(block)).split('\n');
      rest = lines.pop();
      for (const line of lines) {
        if (!line.startsWith('PuzzleId,')) yield parseLine(line);
      }
    }
  } finally {
    closeSync(file);
  }
}

function readBytes(file, offset, size) {
  const buffer = Buffer.alloc(size);
  return readSync(file, buffer, 0, size, offset) === size ? buffer : null;
}

function parseLine(line) {
  const [id, fen, moves, rating, deviation, popularity, plays, themes] =
    line.split(',');
  return {
    id,
    fen,
    moves,
    rating: Number(rating),
    deviation: Number(deviation),
    popularity: Number(popularity),
    plays: Number(plays),
    themes: themes.split(' '),
  };
}
