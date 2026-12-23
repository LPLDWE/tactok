export const START_RATING = 1500;

// The most points one puzzle can change the rating by.
const K = 32;

export type PuzzleResult = 'solved' | 'failed';

/** The chance (0 to 1) that a player solves a puzzle, by the Elo formula. */
export function expectedScore(player: number, puzzle: number): number {
  return 1 / (1 + 10 ** ((puzzle - player) / 400));
}

/** How much the player's rating changes, for example 12 or -20. */
export function ratingChange(
  player: number,
  puzzle: number,
  result: PuzzleResult,
): number {
  const score = result === 'solved' ? 1 : 0;
  return Math.round(K * (score - expectedScore(player, puzzle)));
}
