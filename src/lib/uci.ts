import { Chess } from 'chess.js';
import { sideToMove } from './puzzle';

/** Always from White's point of view, so plus is good for White. */
export type Score = { type: 'pawns' | 'mate'; value: number };

export type Evaluation = {
  /** The position it belongs to. */
  fen: string;
  /** How many half moves the engine looked ahead. */
  depth: number;
  score: Score;
  /** The best line, with moves like "d6c5". */
  moves: string[];
};

/** Reads an "info" line of the engine, or returns null for any other line. */
export function parseInfo(fen: string, line: string): Evaluation | null {
  const depth = / depth (\d+)/.exec(line);
  const score = / score (cp|mate) (-?\d+)/.exec(line);
  const moves = / pv (.+)$/.exec(line);
  if (!depth || !score || !moves) return null;

  // The engine counts for the side to move.
  const sign = sideToMove(fen) === 'white' ? 1 : -1;
  const value = Number(score[2]) * sign;
  return {
    fen,
    depth: Number(depth[1]),
    score:
      score[1] === 'cp'
        ? { type: 'pawns', value: value / 100 }
        : { type: 'mate', value },
    moves: moves[1].trim().split(' '),
  };
}

/** For example "+1.3", or "−M4" if Black mates in four. */
export function formatScore({ type, value }: Score): string {
  if (type === 'mate') return `${value < 0 ? '−' : '+'}M${Math.abs(value)}`;
  const text = Math.abs(value).toFixed(1);
  if (text === '0.0') return text;
  return `${value < 0 ? '−' : '+'}${text}`;
}

/**
 * White's chance to win, from 0 to 1. The formula is from Lichess, see
 * https://lichess.org/page/accuracy.
 */
export function winningChance({ type, value }: Score): number {
  if (type === 'mate') return value > 0 ? 1 : 0;
  return 1 / (1 + Math.exp(-0.368208 * value));
}

/** Turns engine moves into a readable line, like "24. Qh7+ Kf8 25. Qh8#". */
export function formatLine(fen: string, moves: string[]): string {
  const chess = new Chess(fen);
  const words: string[] = [];
  for (const move of moves) {
    const isWhite = chess.turn() === 'w';
    if (isWhite) words.push(`${chess.moveNumber()}.`);
    else if (words.length === 0) words.push(`${chess.moveNumber()}...`);
    try {
      words.push(chess.move(move).san);
    } catch {
      break;
    }
  }
  return words.join(' ');
}

/** Why the game is over in this position, or null if it goes on. */
export function gameResult(fen: string): string | null {
  const chess = new Chess(fen);
  if (chess.isCheckmate()) return 'Checkmate';
  if (chess.isStalemate()) return 'Stalemate';
  if (chess.isInsufficientMaterial()) return 'Draw';
  return null;
}
