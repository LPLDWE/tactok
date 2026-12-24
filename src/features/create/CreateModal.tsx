import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IconButton } from '../../components/IconButton';
import { Toast } from '../../components/Toast';
import { saveOwnPuzzle } from '../../db/ownPuzzles';
import type { Lines } from '../../lib/lines';
import {
  EMPTY_BOARD,
  sideAtBottom,
  toFen,
  turnAround,
} from '../../lib/position';
import { colors, fonts } from '../../theme';
import { PictureStep } from './PictureStep';
import { Picture } from './pickPicture';
import { Draft, PositionStep } from './PositionStep';
import { SolutionHelp } from './SolutionHelp';
import { SolutionStep } from './SolutionStep';
import { SourceStep } from './SourceStep';

const emptyDraft: Draft = {
  pieces: EMPTY_BOARD,
  bottom: 'white',
  sideToMove: 'white',
  unsure: [],
  photo: null,
};

type Step = 'source' | 'picture' | 'position' | 'solution';

const titles: Record<Step, string> = {
  source: 'New puzzle',
  picture: 'New puzzle',
  position: 'Position',
  solution: 'Solution',
};

type CreateProps = {
  onClose: () => void;
  onSaved: () => void;
};

/** Adds a puzzle: from a picture or by hand, then its solution. */
export function CreateModal(props: CreateProps & { isOpen: boolean }) {
  const { isOpen, ...create } = props;
  return isOpen ? <Create {...create} /> : null;
}

function Create({ onClose, onSaved }: CreateProps) {
  const db = useSQLiteContext();
  const { top, bottom } = useSafeAreaInsets();
  const [step, setStep] = useState<Step>('source');
  const [picture, setPicture] = useState<Picture | null>(null);
  const [draft, setDraft] = useState(emptyDraft);
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [error, setError] = useState<{ id: number; message: string } | null>(
    null,
  );

  function showError(message: string) {
    setError((last) => ({ id: (last?.id ?? 0) + 1, message }));
  }

  function openPicture(next: Picture) {
    setError(null);
    setPicture(next);
    setStep('picture');
  }

  function backToSource() {
    setPicture(null);
    setStep('source');
  }

  function goBack() {
    if (step === 'source') onClose();
    else if (step === 'solution') setStep('position');
    else backToSource();
  }

  async function save(lines: Lines) {
    await saveOwnPuzzle(db, {
      fen: toFen(draft.pieces, draft.sideToMove),
      lines,
    });
    onSaved();
  }

  return (
    <Modal
      visible
      animationType="slide"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={goBack}
    >
      {/* A modal is a window of its own, so gestures need their own root. */}
      <GestureHandlerRootView
        style={[styles.screen, { paddingTop: top, paddingBottom: bottom }]}
      >
        <View style={styles.header}>
          {step !== 'source' && (
            <IconButton
              icon="arrow-back"
              color={colors.text}
              label="Back"
              onPress={goBack}
            />
          )}
          <Text
            style={[styles.title, step === 'source' && styles.firstTitle]}
            accessibilityRole="header"
          >
            {titles[step]}
          </Text>
          {step === 'solution' && (
            <IconButton
              icon="info-outline"
              color={colors.text}
              label="How to add the solution"
              onPress={() => setIsHelpOpen(true)}
            />
          )}
          <IconButton
            icon="close"
            color={colors.text}
            label="Close"
            onPress={onClose}
          />
        </View>
        {step === 'source' && (
          <SourceStep
            onPicture={openPicture}
            onError={showError}
            onByHand={() => {
              setDraft(emptyDraft);
              setStep('position');
            }}
          />
        )}
        {step === 'picture' && picture && (
          <PictureStep
            picture={picture}
            onRead={({ pieces, unsure, photo }) => {
              // The picture shows Black at the bottom in some puzzles.
              const side = sideAtBottom(pieces);
              setDraft({
                pieces: side === 'white' ? pieces : turnAround(pieces),
                bottom: side,
                // Diagrams mostly show the side that is to move at the bottom.
                sideToMove: side,
                unsure: side === 'white' ? unsure : unsure.map((i) => 63 - i),
                photo,
              });
              setStep('position');
            }}
            onFail={(message) => {
              backToSource();
              showError(message);
            }}
          />
        )}
        {step === 'position' && (
          <PositionStep
            draft={draft}
            onChange={setDraft}
            onDone={() => setStep('solution')}
          />
        )}
        {step === 'solution' && (
          <SolutionStep
            fen={toFen(draft.pieces, draft.sideToMove)}
            orientation={draft.sideToMove}
            onSave={save}
            onError={showError}
          />
        )}
        <SolutionHelp
          isOpen={isHelpOpen}
          onClose={() => setIsHelpOpen(false)}
        />
        {error && (
          // Above the button of the later steps.
          <Toast
            key={error.id}
            message={error.message}
            bottom={bottom + 84}
            onHide={() => setError(null)}
          />
        )}
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 8,
  },
  title: {
    flex: 1,
    color: colors.text,
    fontFamily: fonts.bold,
    fontSize: 26,
    lineHeight: 34,
  },
  firstTitle: { paddingLeft: 12 },
});
