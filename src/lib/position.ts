import { Chess, validateFen } from 'chess.js';
import type { Side } from './puzzle';

/**
 * The pieces while a position is set up: one letter per square like in a FEN,
 * from a8 to h1, with a space for an empty square. Unlike a FEN, it can also be
 * a position that is not possible yet.
 */
export type Pieces = string;

export const EMPTY_BOARD: Pieces = ' '.repeat(64);

export function squareAt(index: number): string {
  return 'abcdefgh'[index % 8] + (8 - Math.floor(index / 8));
}

/** Puts a piece on a square. The same piece again takes it away. */
export function putPiece(pieces: Pieces, index: number, piece: string): Pieces {
  const next = pieces[index] === piece ? ' ' : piece;
  return pieces.slice(0, index) + next + pieces.slice(index + 1);
}

/** The same picture, seen from the other side of the board. */
export function turnAround(pieces: Pieces): Pieces {
  return [...pieces].reverse().join('');
}

/**
 * Guesses who is at the bottom of a picture. Pieces are usually closer to their
 * own side, even in the endgame.
 */
export function sideAtBottom(pieces: Pieces): Side {
  const averageRow = (isOwn: (piece: string) => boolean) => {
    const rows = [...pieces].flatMap((piece, index) =>
      piece !== ' ' && isOwn(piece) ? [Math.floor(index / 8)] : [],
    );
    return rows.reduce((sum, row) => sum + row, 0) / rows.length;
  };
  const white = averageRow((piece) => piece === piece.toUpperCase());
  const black = averageRow((piece) => piece === piece.toLowerCase());
  return white < black ? 'black' : 'white';
}

/**
 * Castling is allowed wherever king and rook are at home, because a picture
 * does not tell if they have moved. En passant is not possible on the first move.
 */
export function toFen(pieces: Pieces, sideToMove: Side): string {
  const rows = Array.from({ length: 8 }, (_, row) =>
    pieces
      .slice(row * 8, row * 8 + 8)
      .replace(/ +/g, (empty) => String(empty.length)),
  );
  const isAt = (index: number, piece: string) => pieces[index] === piece;
  const castling = [
    isAt(60, 'K') && isAt(63, 'R') && 'K',
    isAt(60, 'K') && isAt(56, 'R') && 'Q',
    isAt(4, 'k') && isAt(7, 'r') && 'k',
    isAt(4, 'k') && isAt(0, 'r') && 'q',
  ].filter(Boolean);
  const turn = sideToMove === 'white' ? 'w' : 'b';
  return `${rows.join('/')} ${turn} ${castling.join('') || '-'} - 0 1`;
}

/** Says why nobody can play from this position, or returns null if they can. */
export function findProblem(pieces: Pieces, sideToMove: Side): string | null {
  const count = (piece: string) => pieces.split(piece).length - 1;
  if (count('K') !== 1) return 'White needs exactly one king.';
  if (count('k') !== 1) return 'Black needs exactly one king.';
  if (/p/i.test(pieces.slice(0, 8) + pieces.slice(56))) {
    return 'Pawns cannot be on the first or last rank.';
  }
  const fen = toFen(pieces, sideToMove);
  if (!validateFen(fen).ok) return 'This position is not possible.';

  const chess = new Chess(fen);
  const [ownKing, otherKing] = sideToMove === 'white' ? 'Kk' : 'kK';
  const other = squareAt(pieces.indexOf(otherKing)) as Parameters<
    Chess['isAttacked']
  >[0];
  if (chess.isAttacked(other, ownKing === 'K' ? 'w' : 'b')) {
    const name = sideToMove === 'white' ? 'Black' : 'White';
    return `${name} is in check, so it has to be ${name}’s move.`;
  }
  if (chess.moves().length === 0) return 'There is no legal move.';
  return null;
}
