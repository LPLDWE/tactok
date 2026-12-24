import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readSolution } from '../src/lib/solution';

const FEN = '3r2k1/5ppp/8/8/8/8/4Q3/4R1K1 w - - 0 1';
const MOVES = ['e2e8', 'd8e8', 'e1e8'];

test('reads English and German moves', () => {
  assert.deepEqual(readSolution(FEN, '1.Qe8+! Rxe8 2.Rxe8#'), MOVES);
  assert.deepEqual(readSolution(FEN, '1. De8+ Txe8 2. Txe8#'), MOVES);
});

test('reads moves with pieces that were not recognised', () => {
  assert.deepEqual(readSolution(FEN, '1.We8+! Hxe8 2.Exe8#'), MOVES);
});

test('finds the solution between others and skips side lines', () => {
  const page = `41. 1.Nf6+ gxf6 2.Qg4+ Kh8 3.Rd3 wins.
    42. 1.Qe8+! (1.Qe7? h6) Rxe8 2.Rxe8#
    43. 1.Bxh7+ Kxh7 2.Ng5+ Kg8`;
  assert.deepEqual(readSolution(FEN, page), MOVES);
});

test('stops instead of guessing when a move is missing', () => {
  assert.deepEqual(readSolution(FEN, '1.Qe8+ ~~~ 2.Rxe8#'), ['e2e8']);
});

test('finds nothing in normal text', () => {
  assert.deepEqual(readSolution(FEN, 'White wins in a few moves.'), []);
});
