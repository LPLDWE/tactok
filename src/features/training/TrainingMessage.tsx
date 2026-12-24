import { ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../../theme';

type TrainingMessageProps = {
  title: string;
  text: string;
  /** Buttons or other actions. */
  children?: ReactNode;
};

/** Shown instead of the puzzles, for example on a rest day. */
export function TrainingMessage(props: TrainingMessageProps) {
  const { title, text, children } = props;
  return (
    <ScrollView contentContainerStyle={styles.screen}>
      <Text style={styles.title} accessibilityRole="header">
        {title}
      </Text>
      <Text style={styles.text}>{text}</Text>
      <View style={styles.actions}>{children}</View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 24,
    paddingHorizontal: 24,
  },
  title: {
    color: colors.text,
    fontFamily: fonts.bold,
    fontSize: 26,
    lineHeight: 34,
    textAlign: 'center',
  },
  text: {
    marginTop: 8,
    color: colors.textMuted,
    fontFamily: fonts.medium,
    fontSize: 18,
    lineHeight: 26,
    textAlign: 'center',
  },
  actions: {
    alignSelf: 'stretch',
    alignItems: 'center',
    gap: 12,
    marginTop: 24,
  },
});
