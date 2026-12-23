import { Chess, Square } from 'chess.js';

export type Side = 'white' | 'black';

export type Puzzle = {
  id: string;
  rating: number;
  /** Position before the opponent's first move. */
  fen: string;
  /** Moves like "d6c5" or "e7e8q". The opponent plays the first one. */
  moves: string[];
};

export type Position = {
  fen: string;
  lastMove: { from: string; to: string } | null;
  isCheckmate: boolean;
};

export function sideToMove(fen: string): Side {
  return fen.split(' ')[1] === 'w' ? 'white' : 'black';
}

export function legalTargets(fen: string, square: string): string[] {
  const moves = new Chess(fen).moves({
    square: square as Square,
    verbose: true,
  });
  return moves.map((move) => move.to);
}

/** Plays a move and returns the new position, or null if the move is illegal. */
export function playMove(fen: string, move: string): Position | null {
  const chess = new Chess(fen);
  const from = move.slice(0, 2);
  const to = move.slice(2, 4);
  try {
    // chess.js ignores the promotion piece if the move is not a promotion.
    chess.move({ from, to, promotion: move[4] ?? 'q' });
  } catch {
    return null;
  }
  return {
    fen: chess.fen(),
    lastMove: { from, to },
    isCheckmate: chess.isCheckmate(),
  };
}
