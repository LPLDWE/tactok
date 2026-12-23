import { Text } from 'react-native';

export type Color = 'white' | 'black';

type PuzzleFooterProps = {
  sideToMove: Color;
};

export function PuzzleFooter({ sideToMove }: PuzzleFooterProps) {
  return (
    <Text style={{ textAlign: 'center' }}>Side to move: {sideToMove}</Text>
  );
}
