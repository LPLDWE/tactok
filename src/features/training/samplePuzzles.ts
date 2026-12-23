import { Puzzle } from '../../lib/puzzle';

// From the Lichess open database (CC0), for example https://lichess.org/training/001wr
export const samplePuzzles: Puzzle[] = [
  {
    id: '001wr',
    rating: 968,
    fen: 'r4rk1/p3ppbp/Pp1q1np1/3PpbB1/2B5/2N5/1PPQ1PPP/3RR1K1 w - - 4 18',
    moves: ['f2f3', 'd6c5', 'g1h1', 'c5c4'],
  },
  {
    id: 'Ti8wB',
    rating: 1866,
    fen: 'r5k1/3rqp1p/2R1p1p1/p2nP3/Pp2NP2/3Q4/1P4PP/5RK1 b - - 1 25',
    moves: ['d5f4', 'd3d7', 'e7d7', 'e4f6', 'g8g7', 'f6d7'],
  },
  {
    id: 'nZtNY',
    rating: 1926,
    fen: 'r1bq1r2/pp4p1/3bp1k1/3p1pNP/6Q1/2P5/PP3PP1/R4RK1 b - - 0 17',
    moves: ['g6h6', 'g5f7', 'h6h7', 'g4g6', 'h7g8', 'f7d8'],
  },
  {
    id: 'RFHD3',
    rating: 1979,
    fen: 'r3r1k1/ppq2ppp/5b2/2p5/2Q5/5N2/PPP2PPP/R3RK2 b - - 0 17',
    moves: ['f6b2', 'e1e8', 'a8e8', 'c4b5', 'c7c6', 'b5b2'],
  },
  {
    id: 'UTNrS',
    rating: 2317,
    fen: '2r1r2k/1p4bP/pn1q1n2/2p1p1B1/P7/2N2R2/1PQ3PP/5R1K b - - 2 25',
    moves: ['e8f8', 'g5f6', 'f8f6', 'f3f6', 'g7f6', 'c3e4'],
  },
];
