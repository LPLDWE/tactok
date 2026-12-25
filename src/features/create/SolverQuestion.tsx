import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../../theme';

type SolverQuestionProps = { onYes: () => void; onNo: () => void };

/** The one question before the solution. After it, SolverButton takes over. */
export function SolverQuestion({ onYes, onNo }: SolverQuestionProps) {
  return (
    <View style={styles.question}>
      <Text style={styles.title} accessibilityRole="header">
        {'Solve with\nStockfish?'}
      </Text>
      <View style={styles.answers}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Yes, solve it with Stockfish"
          onPress={onYes}
          style={({ pressed }) => [styles.yes, pressed && styles.pressed]}
        >
          <MaterialIcons name="memory" size={30} color={colors.background} />
          <Text style={styles.yesLabel}>Yes</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={onNo}
          style={({ pressed }) => [styles.no, pressed && styles.pressed]}
        >
          <Text style={styles.noLabel}>No, add it myself</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  question: {
    flexGrow: 1,
    alignSelf: 'stretch',
    justifyContent: 'center',
    gap: 20,
    paddingHorizontal: 20,
  },
  title: {
    color: colors.text,
    fontFamily: fonts.bold,
    fontSize: 38,
    lineHeight: 42,
    textAlign: 'center',
  },
  answers: { alignSelf: 'center', width: '100%', maxWidth: 400, gap: 4 },
  yes: {
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    borderRadius: 34,
    backgroundColor: colors.accent,
  },
  yesLabel: {
    color: colors.background,
    fontFamily: fonts.bold,
    fontSize: 24,
    lineHeight: 30,
  },
  no: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  noLabel: { color: colors.textMuted, fontFamily: fonts.medium, fontSize: 17 },
  pressed: { opacity: 0.7 },
});
