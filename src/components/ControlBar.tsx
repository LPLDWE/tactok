import { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { colors } from '../theme';

type ControlBarProps = {
  children: ReactNode;
  /** One more button, in a bar of its own on the right. */
  aside?: ReactNode;
};

/** The rounded bar with the buttons below a board. */
export function ControlBar({ children, aside }: ControlBarProps) {
  if (!aside) return <View style={[styles.bar, styles.alone]}>{children}</View>;
  return (
    <View style={styles.row}>
      <View style={[styles.bar, styles.main]}>{children}</View>
      <View style={styles.bar}>{aside}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 30,
    backgroundColor: colors.surface,
  },
  alone: { alignSelf: 'center', width: '81%', maxWidth: 400 },
  row: {
    flexDirection: 'row',
    alignSelf: 'center',
    gap: 8,
    width: '100%',
    maxWidth: 480,
    paddingHorizontal: 12,
  },
  main: { flex: 1 },
});
