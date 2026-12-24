import { Chess, Move } from 'chess.js';

/** What a word says about a move. Everything but the target can be missing. */
type Hint = {
  target: string;
  /** A known letter, or null if there is something unreadable instead. */
  piece: string | null;
  /** Helps to choose between two pieces, such as the b in Nbd7. */
  from: string;
  isCapture: boolean;
  isCheck: boolean;
  promotion: string | null;
  /** The word needed a correction, so it might not be a move at all. */
  isGuess: boolean;
};

/** A move number in front of a move, such as "24." or "24...". */
type Count = { number: number; isBlack: boolean };

type Word = Hint & { count: Count | null };

type Line = { chess: Chess; moves: string[]; score: number };

// English and German letters. B is a bishop, because nobody writes Bauer.
const PIECE_LETTERS: Record<string, string> = {
  K: 'k',
  Q: 'q',
  D: 'q',
  R: 'r',
  T: 'r',
  B: 'b',
  L: 'b',
  N: 'n',
  S: 'n',
};
// Letters that are often read by mistake.
const FILES: Record<string, string> = { '£': 'f', '{': 'f', '¢': 'e' };
const RANKS: Record<string, string> = { l: '1', I: '1', '|': '1', S: '5' };

const MIN_SCORE = 0.5;
/** How many lines are followed at the same time. */
const MAX_LINES = 4;
const MAX_STARTS = 40;

/**
 * Finds the solution of a position in the text of a book page, and returns its
 * moves like "d6c5". Text recognition cannot read the little pieces in chess
 * books, but it gets the squares right. The rules of chess do the rest: only
 * the right solution is a long line of legal moves. That also finds it between
 * the solutions of other puzzles.
 */
export function readSolution(fen: string, text: string): string[] {
  const words = findWords(text);
  const chess = new Chess(fen);
  const isBlack = chess.turn() === 'b';
  const firstMoves = chess.moves({ verbose: true });
  const starts = words
    .map((word, index) => {
      const score = bestScore(firstMoves, word);
      if (score < MIN_SCORE || !word.count) return { index, score };
      // Solutions start with a number, which also tells whose move it is.
      const fits = word.count.isBlack === isBlack;
      return { index, score: score + (fits ? 1 : -1) };
    })
    .filter(({ score }) => score >= MIN_SCORE)
    // Stable, so earlier words win between equal ones.
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_STARTS);

  let best: Line | null = null;
  for (const { index } of starts) {
    const line = follow(fen, words.slice(index));
    if (line && line.score > (best?.score ?? 0)) best = line;
  }
  return best?.moves ?? [];
}

/**
 * Plays the moves for as long as they are legal and the move numbers fit. If a
 * number jumps, a move in between was not readable, or a new solution starts.
 */
function follow(fen: string, words: Word[]): Line | null {
  let lines: Line[] = [{ chess: new Chess(fen), moves: [], score: 0 }];
  /** The number of the first half move, once a move number was seen. */
  let start: number | null = null;
  for (const hint of words) {
    if (hint.count) {
      const { number, isBlack } = hint.count;
      const played = lines[0].moves.length;
      start ??= number * 2 + Number(isBlack) - played;
      if (number * 2 + Number(isBlack) !== start + played) break;
    }
    const next = lines
      .flatMap((line) =>
        line.chess
          .moves({ verbose: true })
          .map((move) => ({ line, move, score: scoreMove(move, hint) })),
      )
      .filter(({ score }) => score >= MIN_SCORE)
      .map((option) => ({
        ...option,
        total: option.line.score + option.score,
      }))
      .sort((a, b) => b.total - a.total)
      .slice(0, MAX_LINES);
    if (next.length === 0) {
      if (hint.isGuess) continue;
      break;
    }
    lines = next.map(({ line, move, total }) => ({
      chess: new Chess(move.after),
      moves: [...line.moves, move.lan],
      score: total,
    }));
  }
  return lines[0].moves.length > 0 ? lines[0] : null;
}

function bestScore(moves: Move[], hint: Hint): number {
  return Math.max(...moves.map((move) => scoreMove(move, hint)), 0);
}

/** How well a legal move fits, from 0 for not at all to about 4. */
function scoreMove(move: Move, hint: Hint): number {
  if (hint.target === 'O-O' || hint.target === 'O-O-O') {
    return move.san.replace(/[+#]/, '') === hint.target ? 4 : 0;
  }
  if (move.to !== hint.target) return 0;
  if (hint.from && !move.from.includes(hint.from)) return 0;

  let score = 1;
  if (hint.piece === move.piece) score += 2;
  else if (hint.piece === null) score += 0.5;
  else score -= 1;
  score += hint.isCapture === move.san.includes('x') ? 0.5 : -0.75;
  score += hint.isCheck === /[+#]/.test(move.san) ? 0.5 : -0.5;
  if (move.promotion) {
    // An unreadable new piece is nearly always a queen.
    if (move.promotion !== (hint.promotion ?? 'q')) return 0;
  }
  if (hint.isGuess) score -= 0.5;
  return score;
}

/** Every word that could be a move, in order. Side lines in brackets are left out. */
function findWords(text: string): Word[] {
  let mainLine = text;
  let before;
  do {
    before = mainLine;
    mainLine = mainLine.replace(/\([^()]*\)/g, ' ');
  } while (mainLine !== before);

  const words: Word[] = [];
  let count: Count | null = null;
  const parts = mainLine
    .replace(/[♔♚]/g, 'K')
    .replace(/[♕♛]/g, 'Q')
    .replace(/[♖♜]/g, 'R')
    .replace(/[♗♝]/g, 'B')
    .replace(/[♘♞]/g, 'N')
    .replace(/[–—−]/g, '-')
    .replace(/×/g, 'x')
    .replace(/…/g, '...')
    .split(/\s+|(\d+\s*\.+)/);
  for (const part of parts) {
    const number = /^(\d+)\s*(\.+)$/.exec(part ?? '');
    if (number) {
      count = { number: Number(number[1]), isBlack: number[2].length > 1 };
      continue;
    }
    const hint = readWord(part ?? '');
    if (!hint) continue;
    words.push({ ...hint, count });
    count = null;
  }
  return words;
}

function readWord(word: string): Hint | null {
  const castling = /^[O0]-[O0](-[O0])?/.exec(word);
  if (castling) {
    return {
      target: castling[1] ? 'O-O-O' : 'O-O',
      piece: 'k',
      from: '',
      isCapture: false,
      isCheck: false,
      promotion: null,
      isGuess: false,
    };
  }

  const parts =
    /^(.*?)([x:]?)([a-h£{¢])([1-8lI|S])(?:=?([QRBNDTLS])|=.{1,2})?([+#†‡!?,.;)]*)$/.exec(
      word,
    );
  if (!parts) return null;
  const [, start, capture, file, rank, promotion, end] = parts;
  // Longer words are text, not a piece that could not be read.
  if (start.length > 4) return null;

  const known = /^([KQDRTBLNS])([a-h]?[1-8]?)$/.exec(start);
  const isPawn = capture ? /^[a-h]$/.test(start) : start === '';
  return {
    target: (FILES[file] ?? file) + (RANKS[rank] ?? rank),
    piece: known ? PIECE_LETTERS[known[1]] : isPawn ? 'p' : null,
    from: known ? known[2] : isPawn ? start : '',
    isCapture: capture !== '',
    isCheck: /[+#†‡]/.test(end),
    promotion: promotion ? PIECE_LETTERS[promotion] : null,
    isGuess: file in FILES || rank in RANKS,
  };
}
