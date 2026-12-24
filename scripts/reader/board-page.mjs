// The page that turns a picture of a diagram into a position.
import { findBoards, project } from './board.mjs';
import { loadNetwork } from './network.mjs';
import { decode, embedded, ready, receivePicture, toDataUrl } from './page.mjs';
import { readSquares } from './squares.mjs';

const network = loadNetwork(JSON.parse(embedded('network')), decode);
let picture = null;
let boards = [];

window.tasks = {
  /** Returns the four corners of every board, as a share of the picture. */
  async findBoards() {
    picture = await receivePicture();
    boards = findBoards(picture);
    return boards.map(({ toImage }) =>
      [
        [0, 0],
        [8, 0],
        [8, 8],
        [0, 8],
      ].map(([column, row]) => {
        const { x, y } = project(toImage, column, row);
        return { x: x / picture.width, y: y / picture.height };
      }),
    );
  },

  readBoard(index) {
    const { pieces, certainty, flat } = readSquares(
      picture,
      boards[index],
      network,
    );
    const { data, width, height, edge } = flat;
    const image = toDataUrl(
      { data: data.map((value) => value * 255), width, height },
      'image/jpeg',
    );
    return { pieces, certainty, image, edge: edge / width };
  },
};
ready();
