import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { ComponentProps } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Sheet } from '../../components/Sheet';
import { colors, fonts } from '../../theme';

type Topic = {
  icon: ComponentProps<typeof MaterialIcons>['name'];
  text: string;
};

const topics: Topic[] = [
  {
    icon: 'photo-camera',
    text: 'Take a photo of the solution, ask Stockfish, or play the moves for both sides.',
  },
  {
    icon: 'memory',
    text: 'Stockfish goes on from the position on the board. On Auto, it stops when you have more than one good move and no sacrifice or mate is close.',
  },
  {
    icon: 'subdirectory-arrow-right',
    text: 'Play another move to add a variation. Each of your moves counts as right, and the opponent picks one of theirs.',
  },
  {
    icon: 'delete-outline',
    text: 'Deletes the move on the board and everything after it. At the start, that is the whole solution.',
  },
  {
    icon: 'flag',
    text: 'The solution ends with your move. An answer after it is not saved.',
  },
];

type SolutionHelpProps = { isOpen: boolean; onClose: () => void };

/** Everything the solution step does not explain by itself. */
export function SolutionHelp({ isOpen, onClose }: SolutionHelpProps) {
  return (
    <Sheet isOpen={isOpen} title="Add the solution" onClose={onClose}>
      <View style={styles.topics}>
        {topics.map(({ icon, text }) => (
          <View key={icon} style={styles.topic}>
            <MaterialIcons name={icon} size={26} color={colors.accent} />
            <Text style={styles.text}>{text}</Text>
          </View>
        ))}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  topics: { gap: 18, paddingTop: 12, paddingHorizontal: 20 },
  topic: { flexDirection: 'row', gap: 16 },
  text: {
    flex: 1,
    color: colors.text,
    fontFamily: fonts.medium,
    fontSize: 16,
    lineHeight: 23,
  },
});
