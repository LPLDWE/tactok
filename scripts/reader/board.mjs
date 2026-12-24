// Finds chessboards in a picture. Where four squares meet, two dark ones face
// each other across a corner. Pieces hardly ever cover these points, and they
// look the same in every book and app, so they are a good thing to search for.
import { blur, sample, shrink } from './image.mjs';

/** How big a square should be, in pixels, while searching for corners. */
const SEARCH_SQUARE = 16;
/** Weak blur keeps small boards sharp, strong blur turns hatching into gray. */
const BLURS = [1.7, 2.8];
/** At least this many of the 49 inner corners have to be found. */
const MIN_CORNERS = 22;
const MIN_CHECKER = 0.8;
/** Weaker corners are noise. */
const MIN_STRENGTH = 6;
/** The corners of one board are about equally strong, even in bad light. */
const MAX_CONTRAST = 6;
const MAX_UNEVEN = 1.2;

/**
 * Returns all boards, from top to bottom and from left to right. toImage maps
 * board coordinates, from 0 to 8 in both directions, to pixels.
 */
export function findBoards(image) {
  const size = Math.max(image.width, image.height);
  const stretched = stretch(image);
  const found = [];
  // The size of the board is unknown, so the search runs at several scales. The
  // smallest board that is found is about a seventh of the picture.
  for (let target = 130; target < 1300; target *= Math.SQRT2) {
    const factor = Math.min(target / size, 1);
    const small = shrink(stretched, factor);
    for (const sigma of BLURS) {
      for (const { h, score, isLightFirst } of findAtScale(
        blur(small, sigma),
      )) {
        const toImage = h.map((v, i) => (i < 6 ? v / factor : v));
        found.push({ toImage, score, isLightFirst });
      }
    }
    if (factor === 1) break;
  }

  found.sort((a, b) => b.score - a.score);
  const boards = [];
  for (const board of found) {
    const center = project(board.toImage, 4, 4);
    const width = distance(
      project(board.toImage, 0, 4),
      project(board.toImage, 8, 4),
    );
    const isNew = boards.every(
      (other) =>
        distance(center, other.center) > Math.max(width, other.width) * 0.6,
    );
    if (isNew) boards.push({ ...board, center, width });
  }
  return boards.sort((a, b) => {
    const isSameRow = Math.abs(a.center.y - b.center.y) < a.width / 2;
    return isSameRow ? a.center.x - b.center.x : a.center.y - b.center.y;
  });
}

/** Makes the best of a dark or pale photo: from black to white. */
export function stretch(image) {
  const every = Math.max(1, Math.floor(image.data.length / 20000));
  const values = image.data.filter((_, i) => i % every === 0).sort();
  const low = values[Math.floor(values.length * 0.02)];
  const high = values[Math.floor(values.length * 0.98)];
  const scale = 255 / Math.max(high - low, 1);
  return { ...image, data: image.data.map((value) => (value - low) * scale) };
}

function findAtScale(image) {
  const points = findCorners(image);
  const grid = new PointGrid(points);
  const boards = [];
  let tries = 0;
  for (const seed of points) {
    if (seed.isUsed) continue;
    if (tries++ > 500) break;
    const net = growNet(seed, grid);
    if (!net) continue;
    const board = fitBoard(net, image);
    if (!board) continue;
    boards.push(board);
    for (const { point } of net) point.isUsed = true;
  }
  return boards;
}

/** Points where the picture is a saddle, strongest first. */
function findCorners({ data, width, height }) {
  const strength = new Float32Array(data.length);
  const twist = new Float32Array(data.length);
  const D = 2;
  for (let y = D; y < height - D; y++) {
    for (let x = D; x < width - D; x++) {
      const i = y * width + x;
      const xx = data[i + D] - 2 * data[i] + data[i - D];
      const yy = data[i + D * width] - 2 * data[i] + data[i - D * width];
      const xy =
        (data[i + D + D * width] -
          data[i - D + D * width] -
          data[i + D - D * width] +
          data[i - D - D * width]) /
        4;
      strength[i] = xy * xy - xx * yy;
      twist[i] = xy;
    }
  }

  const points = [];
  for (let y = D + 1; y < height - D - 1; y++) {
    for (let x = D + 1; x < width - D - 1; x++) {
      const i = y * width + x;
      const s = strength[i];
      if (s < MIN_STRENGTH) continue;
      let isPeak = true;
      for (let dy = -1; dy <= 1 && isPeak; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (strength[i + dy * width + dx] > s) isPeak = false;
        }
      }
      if (!isPeak) continue;
      if (!isCrossing(data, i, width)) continue;
      const shift = (before, after) => {
        const curve = before - 2 * s + after;
        return curve < 0 ? (0.5 * (before - after)) / curve : 0;
      };
      points.push({
        x: x + 0.5 + shift(strength[i - 1], strength[i + 1]),
        y: y + 0.5 + shift(strength[i - width], strength[i + width]),
        strength: s,
        isRising: twist[i] > 0,
        isUsed: false,
      });
    }
  }
  return points.sort((a, b) => b.strength - a.strength).slice(0, 5000);
}

/**
 * True if the four squares around a corner take turns: opposite ones look the
 * same, neighbours do not. That sorts out the outlines of pieces and letters.
 */
function isCrossing(data, i, width) {
  const D = 3;
  const topLeft = data[i - D * width - D];
  const topRight = data[i - D * width + D];
  const bottomLeft = data[i + D * width - D];
  const bottomRight = data[i + D * width + D];
  const contrast = Math.abs(topLeft + bottomRight - topRight - bottomLeft) / 2;
  const uneven =
    Math.abs(topLeft - bottomRight) + Math.abs(topRight - bottomLeft);
  return uneven < contrast * MAX_UNEVEN;
}

/** Finds the points around a place without looking at all of them. */
class PointGrid {
  constructor(points) {
    this.cells = new Map();
    for (const point of points) {
      const key = this.key(point.x, point.y);
      const cell = this.cells.get(key);
      if (cell) cell.push(point);
      else this.cells.set(key, [point]);
    }
  }

  key(x, y) {
    return Math.floor(y / 8) * 10000 + Math.floor(x / 8);
  }

  near(x, y, radius) {
    const result = [];
    for (let cy = y - radius; cy < y + radius + 8; cy += 8) {
      for (let cx = x - radius; cx < x + radius + 8; cx += 8) {
        for (const point of this.cells.get(this.key(cx, cy)) ?? []) {
          if (Math.hypot(point.x - x, point.y - y) <= radius) {
            result.push(point);
          }
        }
      }
    }
    return result;
  }

  /** The closest corner of the other kind. The kinds alternate on a board. */
  closest(x, y, radius, isRising) {
    let best = null;
    let bestDistance = radius;
    for (const point of this.near(x, y, radius)) {
      const d = Math.hypot(point.x - x, point.y - y);
      if (point.isRising === isRising && !point.isUsed && d <= bestDistance) {
        best = point;
        bestDistance = d;
      }
    }
    return best;
  }
}

/** Walks from corner to corner, as long as they form a regular net. */
function growNet(seed, grid) {
  const starts = grid
    .near(seed.x, seed.y, SEARCH_SQUARE * 1.5)
    .map((point) => ({ point, dx: point.x - seed.x, dy: point.y - seed.y }))
    .filter(
      ({ point, dx, dy }) =>
        point.isRising !== seed.isRising &&
        !point.isUsed &&
        dx > SEARCH_SQUARE * 0.6 &&
        Math.abs(dy) < dx * 0.45,
    )
    .sort((a, b) => Math.hypot(a.dx, a.dy) - Math.hypot(b.dx, b.dy));

  let best = null;
  for (const { dx, dy } of starts.slice(0, 4)) {
    const net = walk(seed, { x: dx, y: dy }, { x: -dy, y: dx }, grid);
    if (net.length >= MIN_CORNERS && net.length > (best?.length ?? 0)) {
      best = net;
    }
  }
  return best;
}

function walk(seed, right, down, grid) {
  const { strength } = seed;
  const net = [{ point: seed, column: 0, row: 0, right, down, strength }];
  const taken = new Set([seed]);
  const places = new Set(['0,0']);
  for (let i = 0; i < net.length; i++) {
    const node = net[i];
    for (const [stepX, stepY] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const column = node.column + stepX;
      const row = node.row + stepY;
      const place = `${column},${row}`;
      // No corner of the same board is further away.
      if (Math.max(Math.abs(column), Math.abs(row)) > 6) continue;
      if (places.has(place)) continue;
      const step = stepX ? node.right : node.down;
      const sign = stepX || stepY;
      const x = node.point.x + step.x * sign;
      const y = node.point.y + step.y * sign;
      const reach = Math.hypot(step.x, step.y) * 0.2;
      const point = grid.closest(x, y, reach, !node.point.isRising);
      if (!point || taken.has(point)) continue;
      const contrast = point.strength / node.strength;
      if (contrast > MAX_CONTRAST || contrast < 1 / MAX_CONTRAST) continue;
      // The squares get smaller with the distance, so the step adapts.
      const actual = {
        x: (step.x + (point.x - node.point.x) * sign) / 2,
        y: (step.y + (point.y - node.point.y) * sign) / 2,
      };
      places.add(place);
      taken.add(point);
      net.push({
        point,
        column,
        row,
        right: stepX ? actual : node.right,
        down: stepY ? actual : node.down,
        // Slowly follows the light, but one odd corner does not change much.
        strength: Math.sqrt(node.strength * point.strength),
      });
    }
  }
  return net;
}

/** Finds out which 7 x 7 corners of the net are the inside of a board. */
function fitBoard(net, image) {
  const windows = [];
  const columns = net.map(({ column }) => column);
  const rows = net.map(({ row }) => row);
  const lastColumn = Math.max(...columns);
  const lastRow = Math.max(...rows);
  for (let left = Math.min(...columns) - 2; left <= lastColumn; left++) {
    for (let top = Math.min(...rows) - 2; top <= lastRow; top++) {
      const inside = net.filter(
        ({ column, row }) =>
          column >= left && column < left + 7 && row >= top && row < top + 7,
      );
      if (inside.length >= MIN_CORNERS) windows.push({ left, top, inside });
    }
  }
  if (windows.length === 0) return null;
  windows.sort((a, b) => b.inside.length - a.inside.length);

  // The other windows are the same projection, only moved by whole squares.
  const [{ left, top, inside }] = windows;
  const first = fitWindow(inside, left, top);
  if (!first) return null;
  let best = null;
  for (const window of windows) {
    if (window.inside.length < inside.length - 14) break;
    const h = move(first, window.left - left, window.top - top);
    const { checker, isLightFirst } = measureChecker(h, image);
    // A window that is off by one has a row without squares. That counts more
    // than a few corners, because a frame can look like corners too.
    const score = window.inside.length + checker * 120;
    if (checker >= MIN_CHECKER && score > (best?.score ?? 0)) {
      best = { ...window, checker, isLightFirst, score };
    }
  }
  if (!best) return null;
  const h = fitWindow(best.inside, best.left, best.top);
  if (!h) return null;
  return { h, score: best.score, isLightFirst: best.isLightFirst };
}

function fitWindow(inside, left, top) {
  return fitProjection(
    inside.map(({ point, column, row }) => ({
      x: column - left + 1,
      y: row - top + 1,
      toX: point.x,
      toY: point.y,
    })),
  );
}

/** The same projection, with the origin moved by whole squares. */
function move(h, x, y) {
  const column = (i) => h[i] * x + h[i + 1] * y + h[i + 2];
  const scale = column(6);
  return [h[0], h[1], column(0), h[3], h[4], column(3), h[6], h[7], scale].map(
    (value) => value / scale,
  );
}

/**
 * How many neighbours differ in brightness the way they should, from 0 to 1.
 * Only looks at the edges of the squares, because the pieces are in the middle.
 */
function measureChecker(h, image) {
  const squares = [];
  for (let row = 0; row < 8; row++) {
    for (let column = 0; column < 8; column++) {
      let sum = 0;
      for (const [dx, dy] of [
        [0.14, 0.2],
        [0.86, 0.2],
        [0.14, 0.5],
        [0.86, 0.5],
        [0.2, 0.12],
        [0.8, 0.12],
      ]) {
        const { x, y } = project(h, column + dx, row + dy);
        if (x < -2 || y < -2 || x > image.width + 2 || y > image.height + 2) {
          return { checker: 0, isLightFirst: true };
        }
        sum += sample(image, x, y);
      }
      squares.push(sum / 6);
    }
  }
  let lighter = 0;
  let pairs = 0;
  for (let row = 0; row < 8; row++) {
    for (let column = 0; column < 8; column++) {
      const isFirst = (row + column) % 2 === 0;
      const value = squares[row * 8 + column];
      const others = [];
      if (column < 7) others.push(squares[row * 8 + column + 1]);
      if (row < 7) others.push(squares[row * 8 + column + 8]);
      for (const other of others) {
        const difference = isFirst ? value - other : other - value;
        if (difference > 1.5) lighter++;
        else if (difference < -1.5) lighter--;
        pairs++;
      }
    }
  }
  return { checker: Math.abs(lighter) / pairs, isLightFirst: lighter > 0 };
}

/** Finds the projection that maps x, y to toX, toY. Ignores outliers. */
export function fitProjection(pairs) {
  let used = pairs;
  let h = null;
  for (let round = 0; round < 3; round++) {
    if (used.length < 8) return null;
    h = solveProjection(used);
    if (!h) return null;
    const square = distance(project(h, 3, 4), project(h, 4, 4));
    used = pairs.filter(
      ({ x, y, toX, toY }) =>
        distance(project(h, x, y), { x: toX, y: toY }) < square * 0.12,
    );
  }
  return used.length >= pairs.length * 0.7 ? h : null;
}

function solveProjection(pairs) {
  // Least squares: eight unknowns, the ninth number is always 1.
  const a = Array.from({ length: 8 }, () => new Float64Array(9));
  const add = (row, value) => {
    for (let i = 0; i < 8; i++) {
      for (let j = 0; j < 8; j++) a[i][j] += row[i] * row[j];
      a[i][8] += row[i] * value;
    }
  };
  for (const { x, y, toX, toY } of pairs) {
    add([x, y, 1, 0, 0, 0, -x * toX, -y * toX], toX);
    add([0, 0, 0, x, y, 1, -x * toY, -y * toY], toY);
  }
  for (let i = 0; i < 8; i++) {
    let pivot = i;
    for (let r = i + 1; r < 8; r++) {
      if (Math.abs(a[r][i]) > Math.abs(a[pivot][i])) pivot = r;
    }
    if (Math.abs(a[pivot][i]) < 1e-9) return null;
    [a[i], a[pivot]] = [a[pivot], a[i]];
    for (let r = 0; r < 8; r++) {
      if (r === i) continue;
      const share = a[r][i] / a[i][i];
      for (let c = i; c < 9; c++) a[r][c] -= share * a[i][c];
    }
  }
  return [...a.map((row, i) => row[8] / row[i]), 1];
}

export function project(h, x, y) {
  const w = h[6] * x + h[7] * y + h[8];
  return {
    x: (h[0] * x + h[1] * y + h[2]) / w,
    y: (h[3] * x + h[4] * y + h[5]) / w,
  };
}

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}
