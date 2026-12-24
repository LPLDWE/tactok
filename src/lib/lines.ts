/**
 * A solution with its variations: every line starts at the first move of the
 * puzzle, and lines share their moves up to the point where they part. The
 * first one is the main line.
 */
export type Lines = string[][];

function startsWith(line: string[], start: string[]): boolean {
  return start.every((move, index) => line[index] === move);
}

/** Every move that can follow the played ones, the main one first. */
export function movesAfter(lines: Lines, played: string[]): string[] {
  const moves = lines
    .filter((line) => line.length > played.length && startsWith(line, played))
    .map((line) => line[played.length]);
  return [...new Set(moves)];
}

/** Continues a line, or starts a variation if there is a move already. */
export function addMove(lines: Lines, played: string[], move: string): Lines {
  if (movesAfter(lines, played).includes(move)) return lines;
  const next = [...played, move];
  const end = lines.findIndex(
    (line) => line.length === played.length && startsWith(line, played),
  );
  if (end === -1) return [...lines, next];
  return lines.map((line, index) => (index === end ? next : line));
}

/** Removes the last one of the played moves, and everything that follows it. */
export function removeMove(lines: Lines, played: string[]): Lines {
  const before = played.slice(0, -1);
  const first = lines.findIndex((line) => startsWith(line, played));
  const rest = lines.filter((line) => !startsWith(line, played));
  // What came before stays, unless another line still contains it.
  if (before.length === 0 || rest.some((line) => startsWith(line, before))) {
    return rest;
  }
  return [...rest.slice(0, first), before, ...rest.slice(first)];
}

/**
 * The lines as they are trained. The player has the last move, so an answer
 * after it does not count.
 */
export function finishLines(lines: Lines): Lines {
  return lines
    .map((line) => (line.length % 2 === 0 ? line.slice(0, -1) : line))
    .filter(
      (line, index, all) =>
        line.length > 0 &&
        !all.some(
          (other, otherIndex) =>
            startsWith(other, line) &&
            (other.length > line.length || otherIndex < index),
        ),
    );
}

/** How many moves a line shares with the lines before it. */
export function sharedLength(lines: Lines, index: number): number {
  const line = lines[index];
  const shared = lines.slice(0, index).map((other) => {
    const end = line.findIndex((move, i) => other[i] !== move);
    return end === -1 ? line.length : end;
  });
  return Math.max(0, ...shared);
}
