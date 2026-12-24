import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  isSacrifice,
  Suggestion,
  suggestMoves,
  Think,
} from '../src/lib/suggest';
import type { Score } from '../src/lib/uci';

const FEN = '3r2k1/5ppp/8/8/8/8/4Q3/4R1K1 w - - 0 1';

/** An engine that knows its answers already. */
function answer(answers: [move: string, score: Score][]): Think {
  return async (fen) => {
    const next = answers.shift();
    if (!next) return null;
    return { fen, depth: 1, moves: [next[0]], score: next[1] };
  };
}

async function suggest(
  answers: [string, Score][],
  length: number | null = null,
) {
  let result: Suggestion = { moves: [], brilliant: null };
  await suggestMoves(FEN, {
    player: 'white',
    length,
    think: answer(answers),
    onSuggestion: (suggestion) => {
      result = suggestion;
    },
  });
  return result;
}

const pawns = (value: number): Score => ({ type: 'pawns', value });
const mate = (value: number): Score => ({ type: 'mate', value });

test('goes on until mate and finds the brilliant move', async () => {
  const { moves, brilliant } = await suggest([
    ['e2e8', mate(2)],
    ['d8e8', mate(1)],
    ['e1e8', mate(1)],
  ]);
  assert.deepEqual(moves, ['e2e8', 'd8e8', 'e1e8']);
  assert.equal(brilliant, 0);
});

test('stops when there is more than one good move', async () => {
  const { moves } = await suggest([
    ['e2e7', pawns(5)],
    ['e2f3', pawns(0)],
    ['d8c8', pawns(5)],
    ['e7b7', pawns(5)],
    ['e7d7', pawns(4.5)],
  ]);
  assert.deepEqual(moves, ['e2e7']);
});

test('looks behind an ordinary move for a mate', async () => {
  const { moves } = await suggest([
    ['g1f1', pawns(5)],
    ['g1h1', pawns(5)],
    ['d8c8', pawns(5)],
    ['f1g1', pawns(5)],
    ['f1f2', pawns(5)],
    ['c8d8', mate(2)],
    ['e2e8', mate(2)],
    ['d8e8', mate(1)],
    ['e1e8', mate(1)],
  ]);
  assert.equal(moves.length, 7);
});

test('finds as many moves as asked for', async () => {
  const answers: [string, Score][] = [
    ['e2e7', pawns(5)],
    ['e2f3', pawns(5)],
    ['d8c8', pawns(5)],
    ['e7b7', pawns(5)],
    ['e7d7', pawns(5)],
    ['c8d8', pawns(5)],
  ];
  const { moves } = await suggest(answers, 2);
  assert.deepEqual(moves, ['e2e7', 'd8c8', 'e7b7']);
});

test('knows a sacrifice from a trade', () => {
  assert.equal(isSacrifice(FEN, 'e2e8'), true);
  assert.equal(isSacrifice(FEN, 'e2f3'), false);
  const trade = '3r2k1/5ppp/8/8/8/8/5PPP/3RR1K1 w - - 0 1';
  assert.equal(isSacrifice(trade, 'd1d8'), false);
});
