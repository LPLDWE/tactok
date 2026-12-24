import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator } from 'react-native';
import { TextButton } from '../../components/TextButton';
import { colors } from '../../theme';
import { fillStock } from '../offline/stock';
import { TrainingMessage } from './TrainingMessage';

/** Shown when every puzzle on the device is played. Tries to get new ones. */
export function OutOfStock({ onFilled }: { onFilled: () => void }) {
  const db = useSQLiteContext();
  const [hasFailed, setHasFailed] = useState(false);

  const fill = useCallback(() => {
    fillStock(db)
      .then(onFilled)
      .catch((error) => {
        console.warn('Could not refill the puzzles', error);
        setHasFailed(true);
      });
  }, [db, onFilled]);

  useEffect(() => fill(), [fill]);

  if (!hasFailed) {
    return (
      <TrainingMessage title="Getting new puzzles" text="Just a moment.">
        <ActivityIndicator color={colors.accent} />
      </TrainingMessage>
    );
  }
  return (
    <TrainingMessage
      title="Out of puzzles"
      text="You have played every puzzle on this device. Connect to the internet to get new ones."
    >
      <TextButton
        label="Try again"
        onPress={() => {
          setHasFailed(false);
          fill();
        }}
      />
    </TrainingMessage>
  );
}
