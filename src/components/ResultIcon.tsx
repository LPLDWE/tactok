import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { StyleSheet, View } from 'react-native';
import { colors } from '../theme';

type ResultIconProps = { isCorrect: boolean; size: number };

/** A check mark on green or a cross on red. */
export function ResultIcon({ isCorrect, size }: ResultIconProps) {
  return (
    <View
      style={[
        styles.circle,
        {
          width: size,
          height: size,
          backgroundColor: isCorrect ? colors.moveCorrect : colors.moveWrong,
        },
      ]}
    >
      <MaterialIcons
        name={isCorrect ? 'check' : 'close'}
        size={size * 0.75}
        color={colors.onMoveBadge}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
  },
});
