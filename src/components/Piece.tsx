import { memo } from 'react';
import { JsxAST, parse, SvgAst } from 'react-native-svg';
import { giocoPieces } from '../assets/pieces/gioco';

export type PieceType = keyof typeof giocoPieces;

// SvgXml would parse the same XML again for every piece on every board.
const parsedPieces = new Map<PieceType, JsxAST | null>();

function parsedPiece(type: PieceType): JsxAST | null {
  let ast = parsedPieces.get(type);
  if (ast === undefined) {
    ast = parse(giocoPieces[type]);
    parsedPieces.set(type, ast);
  }
  return ast;
}

type PieceProps = { type: PieceType; size: number };

export const Piece = memo(function Piece({ type, size }: PieceProps) {
  return (
    <SvgAst ast={parsedPiece(type)} override={{ width: size, height: size }} />
  );
});
