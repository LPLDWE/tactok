import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findBoards, project } from '../scripts/reader/board.mjs';

/** Draws an empty board, seen a bit from the side. */
function drawBoard() {
  const width = 600;
  const height = 700;
  const data = new Float32Array(width * height).fill(235);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const column = (x - 100 - y * 0.05) / 45;
      const row = (y - 150 - x * 0.04) / 45;
      if (column < 0 || column >= 8 || row < 0 || row >= 8) continue;
      const isDark = (Math.floor(column) + Math.floor(row)) % 2 === 1;
      data[y * width + x] = isDark ? 120 : 225;
    }
  }
  return { data, width, height };
}

test('finds a tilted board and its corner', () => {
  const boards = findBoards(drawBoard());
  assert.equal(boards.length, 1);
  assert.equal(boards[0].isLightFirst, true);
  const corner = project(boards[0].toImage, 0, 0);
  assert.ok(Math.hypot(corner.x - 107.7, corner.y - 154.3) < 5);
});

test('finds no board on an empty page', () => {
  const data = new Float32Array(400 * 400).fill(230);
  assert.deepEqual(findBoards({ data, width: 400, height: 400 }), []);
});
