import { ControlBar } from '../../components/ControlBar';
import { IconButton } from '../../components/IconButton';
import { colors } from '../../theme';

type PuzzleControlsProps = {
  /** The bar is gray until the puzzle is started. */
  isStarted: boolean;
  isTipShown: boolean;
  /** Then the analysis takes the place of the flag. */
  isGameOver: boolean;
  onBack?: () => void;
  onForward?: () => void;
  onTip?: () => void;
  onSolution?: () => void;
  onAnalyze?: () => void;
  onSettings?: () => void;
};

export function PuzzleControls(props: PuzzleControlsProps) {
  const { isStarted, isTipShown, isGameOver } = props;
  const { onBack, onForward, onTip, onSolution, onAnalyze, onSettings } = props;
  const color = isStarted ? colors.accent : colors.textMuted;
  return (
    <ControlBar>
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
        icon="lightbulb-outline"
        color={color}
        label="Tip"
        isActive={isTipShown}
        onPress={onTip}
      />
      {isGameOver ? (
        <IconButton
          icon="biotech"
          color={color}
          label="Analyze"
          onPress={onAnalyze}
        />
      ) : (
        <IconButton
          icon="outlined-flag"
          color={color}
          label="Give up and see the solution"
          onPress={onSolution}
        />
      )}
      <IconButton
        icon="settings"
        color={colors.textMuted}
        label="Settings"
        onPress={onSettings}
      />
    </ControlBar>
  );
}
