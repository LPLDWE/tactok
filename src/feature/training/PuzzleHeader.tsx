import { StyleSheet, Text, View } from 'react-native';

export type Level = 'Easy' | 'Medium' | 'Hard';

type PuzzleHeaderProps = {
  level: Level;
  puzzleId: string;
};

export function PuzzleHeader({ level, puzzleId }: PuzzleHeaderProps) {
  return (
    <View style={styles.header}>
      <Text style={styles.id}>Tactic #{puzzleId}</Text>
      <View style={styles.levelRow}>
        <Text style={styles.level}>{level}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    alignItems: 'center',
    gap: 4,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  id: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  levelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  level: {
    fontSize: 16,
    fontWeight: '600',
  },
});
