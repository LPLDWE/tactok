import { StyleSheet, View } from 'react-native';
import { IconButton } from '../../components/IconButton';
import { colors } from '../../theme';

type PuzzleControlsProps = {
  /** The bar is gray until the puzzle is started. */
  isStarted: boolean;
  isTipShown: boolean;
  onBack?: () => void;
  onForward?: () => void;
  onTip?: () => void;
  onSolution?: () => void;
};

export function PuzzleControls(props: PuzzleControlsProps) {
  const { isStarted, isTipShown, onBack, onForward, onTip, onSolution } = props;
  const color = isStarted ? colors.accent : colors.textMuted;
  return (
    <View style={styles.bar}>
      <IconButton
        icon="arrow-back"
        color={color}
        label="Previous move"
        onPress={onBack}
      />
      <IconButton
        icon="arrow-forward"
        color={color}
        label="Next move"
        onPress={onForward}
      />
      <IconButton
        icon="info-outline"
        color={color}
        label="Tip"
        isActive={isTipShown}
        onPress={onTip}
      />
      <IconButton
        icon="lightbulb-outline"
        color={color}
        label="Solution"
        onPress={onSolution}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignSelf: 'center',
    justifyContent: 'space-evenly',
    width: '81%',
    maxWidth: 400,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 30,
    backgroundColor: colors.surface,
  },
});
