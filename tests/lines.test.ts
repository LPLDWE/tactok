import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  addMove,
  finishLines,
  movesAfter,
  removeMove,
  sharedLength,
} from '../src/lib/lines';

const MAIN = ['a', 'b', 'c'];

test('continues a line and starts a variation at another move', () => {
  assert.deepEqual(addMove([['a', 'b']], ['a', 'b'], 'c'), [MAIN]);
  assert.deepEqual(addMove([MAIN], ['a', 'b'], 'c'), [MAIN]);
  assert.deepEqual(addMove([MAIN], ['a'], 'x'), [MAIN, ['a', 'x']]);
});

test('knows every move that can follow', () => {
  const lines = [MAIN, ['a', 'x', 'y'], ['z']];
  assert.deepEqual(movesAfter(lines, []), ['a', 'z']);
  assert.deepEqual(movesAfter(lines, ['a']), ['b', 'x']);
  assert.deepEqual(movesAfter(lines, MAIN), []);
});

test('removes a move with everything after it', () => {
  assert.deepEqual(removeMove([MAIN], ['a', 'b']), [['a']]);
  assert.deepEqual(removeMove([MAIN], ['a']), []);
  // Before the first move, that is everything.
  assert.deepEqual(removeMove([MAIN, ['x']], []), []);
  // The variation takes the place of the main line.
  assert.deepEqual(removeMove([MAIN, ['x']], ['a']), [['x']]);
  assert.deepEqual(removeMove([MAIN, ['a', 'x']], ['a', 'b']), [['a', 'x']]);
});

test('ends every line with a move of the player', () => {
  assert.deepEqual(finishLines([['a', 'b']]), [['a']]);
  assert.deepEqual(finishLines([MAIN, ['a', 'x']]), [MAIN]);
  assert.deepEqual(finishLines([[], ['a', 'b'], ['a', 'x']]), [['a']]);
});

test('finds where a variation starts', () => {
  assert.equal(sharedLength([MAIN, ['a', 'x']], 0), 0);
  assert.equal(sharedLength([MAIN, ['a', 'x']], 1), 1);
});
