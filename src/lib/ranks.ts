// From the lowest to the highest. New players start with bronze.
export const CROWNS = [
  { name: 'bronze', from: 0 },
  { name: 'silver', from: 1700 },
  { name: 'gold', from: 1900 },
  { name: 'emerald', from: 2100 },
  { name: 'diamond', from: 2300 },
  { name: 'ruby', from: 2500 },
  { name: 'legend', from: 2700 },
] as const;

export type Crown = (typeof CROWNS)[number]['name'];

/** The crown a player wears at this rating. */
export function crownFor(rating: number): Crown {
  return CROWNS.findLast((crown) => rating >= crown.from)?.name ?? 'bronze';
}

// All puzzles are in this range, see "Puzzles" in the README.
const EASIEST = 2200;
const HARDEST = 2800;

export const MAX_DIFFICULTY = 5;

/** From 1 to 5, compared to the other puzzles and not to the player. */
export function difficultyOf(puzzleRating: number): number {
  const share = (puzzleRating - EASIEST) / (HARDEST - EASIEST);
  const level = Math.floor(share * MAX_DIFFICULTY) + 1;
  return Math.min(Math.max(level, 1), MAX_DIFFICULTY);
}
