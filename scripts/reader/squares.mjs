// Cuts a board out of the picture and reads the pieces on its squares.
import { project } from './board.mjs';
import { sample, shrink } from './image.mjs';
import { classify, INPUT } from './network.mjs';

/** The order of the classes. A space is an empty square. */
const PIECES = ' PNBRQKpnbrqk';
/** A bit of the neighbours, in case the edges are not quite right. */
const MARGIN = 0.09;

/**
 * Reads the 64 squares from the top left to the bottom right. pieces is one
 * letter per square like in a FEN, and certainty goes from 0 to 1. Also works
 * if the picture is on its side or upside down, which often happens when a
 * phone is held flat over a book.
 */
export function readSquares(image, board, network) {
  // The square at the top left is always light, so two ways are left.
  const [first, second] = (board.isLightFirst ? [0, 2] : [1, 3]).map((turns) =>
    readUpright(
      image,
      { ...board, toImage: turn(board.toImage, turns) },
      network,
    ),
  );
  return second.total > first.total ? second : first;
}

function readUpright(image, board, network) {
  const flat = flatten(image, board);
  const results = [];
  for (let row = 0; row < 8; row++) {
    for (let column = 0; column < 8; column++) {
      const chances = classify(network, cut(flat, column, row));
      const certainty = Math.max(...chances);
      results.push({ piece: PIECES[chances.indexOf(certainty)], certainty });
    }
  }
  return {
    pieces: results.map(({ piece }) => piece).join(''),
    certainty: results.map(({ certainty }) => certainty),
    total: results.reduce((sum, r) => sum + Math.log(r.certainty), 0),
    flat,
  };
}

/** The same board, turned by a quarter as often as given. */
function turn(h, turns) {
  if (turns === 0) return h;
  // The new corner at the top left is the old one at the bottom left.
  const turned = [0, 3, 6].flatMap((i) => [
    h[i + 1] * -1,
    h[i],
    h[i + 1] * 8 + h[i + 2],
  ]);
  return turn(turned, turns - 1);
}

/** The board seen from above, with an edge of one tenth of a square. */
export function flatten(image, { toImage, width }) {
  const square = INPUT / (1 + 2 * MARGIN);
  // Shrunk first, so that every pixel counts and not only a few of them.
  const factor = Math.min((square * 8 * 2) / width, 1);
  const source = shrink(image, factor);
  const edge = Math.ceil(MARGIN * square);
  const size = Math.round(8 * square) + 2 * edge;
  const data = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let sum = 0;
      for (const [dx, dy] of [
        [0.25, 0.25],
        [0.75, 0.25],
        [0.25, 0.75],
        [0.75, 0.75],
      ]) {
        const point = project(
          toImage,
          (x + dx - edge) / square,
          (y + dy - edge) / square,
        );
        sum += sample(source, point.x * factor, point.y * factor);
      }
      data[y * size + x] = sum / 4;
    }
  }

  // From black to white, like the pictures the network has learned from.
  const sorted = data.slice().sort();
  const low = sorted[Math.floor(sorted.length * 0.02)];
  const high = sorted[Math.floor(sorted.length * 0.98)];
  const range = Math.max(high - low, 1);
  return {
    data: data.map((v) => Math.min(Math.max((v - low) / range, 0), 1)),
    width: size,
    height: size,
    square,
    edge,
  };
}

function cut(flat, column, row) {
  const input = new Float32Array(INPUT * INPUT);
  const left = flat.edge + (column - MARGIN) * flat.square;
  const top = flat.edge + (row - MARGIN) * flat.square;
  for (let y = 0; y < INPUT; y++) {
    for (let x = 0; x < INPUT; x++) {
      input[y * INPUT + x] = sample(flat, left + x + 0.5, top + y + 0.5);
    }
  }
  return input;
}
