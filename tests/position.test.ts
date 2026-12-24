import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  EMPTY_BOARD,
  findProblem,
  putPiece,
  sideAtBottom,
  squareAt,
  toFen,
  turnAround,
} from '../src/lib/position';

/** Sets up a board from words like "Kg1". */
function setUp(words: string) {
  return words.split(' ').reduce((pieces, word) => {
    const index = Array.from({ length: 64 }, (_, i) => squareAt(i)).indexOf(
      word.slice(1),
    );
    return putPiece(pieces, index, word[0]);
  }, EMPTY_BOARD);
}

test('writes a FEN with castling where king and rook are at home', () => {
  assert.equal(
    toFen(setUp('Ke1 Rh1 ke8 ra8 pd5'), 'white'),
    'r3k3/8/8/3p4/8/8/8/4K2R w Kq - 0 1',
  );
});

test('takes a piece away when it is put on its square again', () => {
  const pieces = setUp('Kg1');
  assert.equal(putPiece(pieces, 62, 'K'), EMPTY_BOARD);
});

test('guesses who is at the bottom of a picture', () => {
  const pieces = setUp('Kg1 Pg2 Ph2 kg8 pg7 ph7');
  assert.equal(sideAtBottom(pieces), 'white');
  assert.equal(sideAtBottom(turnAround(pieces)), 'black');
});

test('says why a position cannot be played', () => {
  assert.match(findProblem(setUp('Kg1'), 'white') ?? '', /Black needs/);
  assert.match(findProblem(setUp('Kg1 kg8 Pa8'), 'white') ?? '', /Pawns/);
  const check = setUp('Kg1 kg8 Re8');
  assert.match(findProblem(check, 'white') ?? '', /Black is in check/);
  assert.equal(findProblem(check, 'black'), null);
});
