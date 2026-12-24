import { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { colors } from '../theme';

/** The rounded bar with the buttons below a board. */
export function ControlBar({ children }: { children: ReactNode }) {
  return <View style={styles.bar}>{children}</View>;
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignSelf: 'center',
    justifyContent: 'space-evenly',
    width: '81%',
    maxWidth: 400,
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 30,
    backgroundColor: colors.surface,
  },
});
