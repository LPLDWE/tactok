import { StyleSheet, View } from 'react-native';
import { Level, PuzzleHeader } from './PuzzleHeader';
import { BoardComponent } from '../../components/Board';
import { Color, PuzzleFooter } from './PuzzleFooter';

type PuzzleScreenProps = {
  level: Level;
  color: Color;
};

export function PuzzleScreen({ level, color }: PuzzleScreenProps) {
  return (
    <View style={styles.screen}>
      <View style={styles.top}>
        <PuzzleHeader level={level} puzzleId="12345" />
        <BoardComponent />
      </View>
      <View style={styles.bottom}>
        <PuzzleFooter sideToMove={color} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  // Header and board take 3/4 of the screen, the footer takes the rest.
  top: {
    flex: 3,
  },
  bottom: {
    flex: 1,
  },
});
