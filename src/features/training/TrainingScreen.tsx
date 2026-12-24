import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { TextButton } from '../../components/TextButton';
import { getPlayerProgress, PlayerProgress } from '../../db/progress';
import { getRating } from '../../db/rating';
import { getTraining, saveAttempt, Training } from '../../db/training';
import { AddButton } from '../create/AddButton';
import { CreateModal } from '../create/CreateModal';
import { fillStock } from '../offline/stock';
import { SettingsModal } from '../settings/SettingsModal';
import { OutOfStock } from './OutOfStock';
import { PuzzleScreen } from './PuzzleScreen';
import { TrainingMessage } from './TrainingMessage';

/** Shows today's puzzles, or why there are none. */
export function TrainingScreen() {
  const db = useSQLiteContext();
  const [loaded, setLoaded] = useState<{
    /** Goes up with every load, so the puzzle screen starts fresh. */
    round: number;
    training: Training;
    rating: number;
  } | null>(null);
  const [progress, setProgress] = useState<PlayerProgress | null>(null);
  const [wantsMore, setWantsMore] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const lastSave = useRef<Promise<void>>(Promise.resolve());

  /** Runs in the background, so a missing connection is not a problem here. */
  const refill = useCallback(() => {
    fillStock(db).catch((error) =>
      console.warn('Could not refill the puzzles', error),
    );
  }, [db]);

  const load = useCallback(
    ({ showsMore = false } = {}) => {
      async function read() {
        await lastSave.current;
        const now = new Date();
        const training = await getTraining(db, now);
        const rating = await getRating(db);
        return { training, rating, progress: await getPlayerProgress(db, now) };
      }
      read()
        .then(({ training, rating, progress }) => {
          setWantsMore(showsMore);
          setProgress(progress);
          setLoaded((last) => ({
            round: (last?.round ?? 0) + 1,
            training,
            rating,
          }));
        })
        .catch((error) => console.error('Could not load the training', error));
    },
    [db],
  );

  /** Keeps the puzzle on the screen, unlike load. */
  const refreshProgress = useCallback(() => {
    getPlayerProgress(db, new Date())
      .then(setProgress)
      .catch((error) => console.error('Could not load the progress', error));
  }, [db]);

  useEffect(() => {
    load();
    refill();
  }, [load, refill]);

  const training = loaded?.training;
  const isPuzzleShown =
    training?.status === 'training' && (training.isDueToday || wantsMore);

  // When the app comes back, it can be online again, and it can be a new day.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      refill();
      // Never interrupts a puzzle.
      if (isPuzzleShown) refreshProgress();
      else load();
    });
    return () => subscription.remove();
  }, [isPuzzleShown, load, refill, refreshProgress]);

  function closeSettings() {
    setIsSettingsOpen(false);
    // New puzzles can matter now, unless there are already some on the screen.
    if (!isPuzzleShown) load();
  }

  function showNewPuzzle() {
    setIsCreateOpen(false);
    // It is the first one now, even if today's portion is already done.
    load({ showsMore: true });
  }

  if (!loaded || !training || !progress) return null;
  const openSettings = () => setIsSettingsOpen(true);
  const openCreate = () => setIsCreateOpen(true);

  return (
    <>
      {isPuzzleShown ? (
        <PuzzleScreen
          key={loaded.round}
          puzzles={training.puzzles}
          startRating={loaded.rating}
          progress={progress}
          onAttempt={(attempt) => {
            lastSave.current = saveAttempt(db, training.cycle, attempt).catch(
              (error) => console.error('Could not save the attempt', error),
            );
            lastSave.current.then(refreshProgress).then(refill);
          }}
          onContinue={() => load()}
          onSettings={openSettings}
          onAdd={openCreate}
        />
      ) : training.status === 'noStock' ? (
        <OutOfStock key={loaded.round} onFilled={load} />
      ) : (
        <Pause
          training={training}
          onMore={() => setWantsMore(true)}
          onSettings={openSettings}
        />
      )}
      {!isPuzzleShown && <AddButton onPress={openCreate} />}
      <CreateModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onSaved={showNewPuzzle}
      />
      <SettingsModal isOpen={isSettingsOpen} onClose={closeSettings} />
    </>
  );
}

type PauseProps = {
  training: Exclude<Training, { status: 'noStock' }>;
  onMore: () => void;
  onSettings: () => void;
};

/** Says why there are no puzzles right now, and what comes next. */
function Pause({ training, onMore, onSettings }: PauseProps) {
  if (training.status === 'noPuzzles') {
    return (
      <TrainingMessage
        title="Set complete"
        text="You have trained with every puzzle there is. New ones show up here once they are online."
      />
    );
  }
  const settingsButton = <TextButton label="Settings" onPress={onSettings} />;
  if (training.status === 'rest') {
    const { next, startsOn } = training;
    const day = startsOn.toLocaleDateString('en', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
    });
    const name = next.number === 1 ? 'Your next set' : `Cycle ${next.number}`;
    return (
      <TrainingMessage title="Time to rest" text={`${name} starts on ${day}.`}>
        {settingsButton}
      </TrainingMessage>
    );
  }
  const { cycle, done, total, daysLeft } = training;
  return (
    <TrainingMessage
      title="Done for today"
      text={`Cycle ${cycle.number}: ${done} of ${total} puzzles, ${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} left.`}
    >
      <TextButton label="Solve more" onPress={onMore} />
      {settingsButton}
    </TrainingMessage>
  );
}
