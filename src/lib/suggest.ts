import { Chess } from 'chess.js';
import { playMove, Side, sideToMove } from './puzzle';
import { Evaluation, gameResult, winningChance } from './uci';

/** Asks the engine for the best line. Returns null if the search was stopped. */
export type Think = (
  fen: string,
  options: {
    milliseconds: number;
    /** Looks only at these moves. */
    moves?: string[];
  },
) => Promise<Evaluation | null>;

/** The first move matters most, and the engine remembers what it saw. */
const FIRST_SEARCH_MS = 2000;
const NEXT_SEARCH_MS = 500;

/** Longer solutions are hard to remember. Counts only the player's moves. */
export const MAX_LENGTH = 6;
/** How many of the player's moves can be ordinary before a brilliant one. */
const MAX_ORDINARY = 2;
/** How much better the best move has to be, as a share of the chance to win. */
const CLEARLY_BETTER = 0.25;
/** A mate in this many moves is played to the end. */
const SHORT_MATE = 5;
/** How much has to be given up for a sacrifice, in pawns. */
const SACRIFICE = 2;

const VALUES = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

export type Suggestion = {
  moves: string[];
  /** The place of the brilliant move: a sacrifice, and the only good move. */
  brilliant: number | null;
};

type SuggestOptions = {
  player: Side;
  /** How many moves the player has to find, or null to let it find the end. */
  length: number | null;
  think: Think;
  /** Called with everything so far, again and again. */
  onSuggestion: (suggestion: Suggestion) => void;
};

/**
 * Finds the solution of a puzzle from any position in it, move by move. Without
 * a length, it goes on while the player has only one good move. After that, it
 * looks a bit further for a sacrifice or a mate that would be worth it.
 */
export async function suggestMoves(
  fen: string,
  { player, length, think, onSuggestion }: SuggestOptions,
): Promise<void> {
  let position = fen;
  const moves: string[] = [];
  let brilliant: number | null = null;
  let playerMoves = 0;
  let ordinary = 0;

  while (playerMoves < (length ?? MAX_LENGTH) && !gameResult(position)) {
    const best = await think(position, {
      milliseconds: moves.length === 0 ? FIRST_SEARCH_MS : NEXT_SEARCH_MS,
    });
    if (!best) return;
    const [move] = best.moves;
    const next = playMove(position, move);
    if (!next) return;
    moves.push(move);

    if (sideToMove(position) === player) {
      playerMoves++;
      const isOnly = await isOnlyMove(position, best, player, think);
      if (isOnly === null) return;
      const isSacrificed = isOnly && isSacrifice(position, move);
      const isWorthIt = isSacrificed || (isOnly && isShortMate(best, player));
      if (isSacrificed) brilliant ??= moves.length - 1;

      const isInRow = ordinary === 0 && (isOnly || playerMoves === 1);
      if (length !== null || isInRow || isWorthIt) {
        ordinary = 0;
        onSuggestion({ moves: [...moves], brilliant });
      } else if (++ordinary > MAX_ORDINARY) {
        return;
      }
    }
    position = next.fen;
  }
}

function isShortMate({ score }: Evaluation, player: Side): boolean {
  const isWinning = score.value > 0 === (player === 'white');
  return (
    score.type === 'mate' && isWinning && Math.abs(score.value) <= SHORT_MATE
  );
}

/** True if the opponent can win more material than the move has won. */
export function isSacrifice(fen: string, move: string): boolean {
  const chess = new Chess(fen);
  const { captured } = chess.move(move);
  const won = captured ? VALUES[captured] : 0;
  const losses = chess.moves({ verbose: true }).map((answer) => {
    if (!answer.captured) return 0;
    const isTakenBack = new Chess(answer.after)
      .moves({ verbose: true })
      .some(({ to }) => to === answer.to);
    return VALUES[answer.captured] - (isTakenBack ? VALUES[answer.piece] : 0);
  });
  return Math.max(0, ...losses) - won >= SACRIFICE;
}

/** Returns null if the search was stopped. */
async function isOnlyMove(
  fen: string,
  best: Evaluation,
  player: Side,
  think: Think,
): Promise<boolean | null> {
  if (isShortMate(best, player)) return true;
  const others = new Chess(fen)
    .moves({ verbose: true })
    .map(({ lan }) => lan)
    .filter((move) => move !== best.moves[0]);
  if (others.length === 0) return true;
  const second = await think(fen, {
    milliseconds: NEXT_SEARCH_MS,
    moves: others,
  });
  if (!second) return null;
  const lead = winningChance(best.score) - winningChance(second.score);
  return (player === 'white' ? lead : -lead) > CLEARLY_BETTER;
}
