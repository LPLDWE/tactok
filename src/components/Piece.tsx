import { SvgXml } from 'react-native-svg';
import { giocoPieces } from '../assets/pieces/gioco';

export type PieceType = keyof typeof giocoPieces;

export function Piece({ type, size }: { type: PieceType; size: number }) {
  return <SvgXml xml={giocoPieces[type]} width={size} height={size} />;
}
