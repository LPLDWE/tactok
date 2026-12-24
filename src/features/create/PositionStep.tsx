import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { ReactNode, useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { IconButton } from '../../components/IconButton';
import { Piece, PieceType } from '../../components/Piece';
import { isLightSquare, SquareLabels } from '../../components/SquareLabels';
import { TextButton } from '../../components/TextButton';
import {
  EMPTY_BOARD,
  findProblem,
  Pieces,
  putPiece,
  squareAt,
  turnAround,
} from '../../lib/position';
import type { Side } from '../../lib/puzzle';
import { colors, fonts } from '../../theme';
import type { ReadBoard } from './PictureStep';

export type Draft = {
  pieces: Pieces;
  /** The side at the bottom of the board, like in the picture. */
  bottom: Side;
  sideToMove: Side;
  /** The squares that were hard to read, until they are touched. */
  unsure: number[];
  /** The board in the picture, to compare. Null if it was set up by hand. */
  photo: ReadBoard['photo'] | null;
};

const ERASER = ' ';
const rows = ['KQRBNP', 'kqrbnp'];

const names: Record<string, string> = {
  k: 'king',
  q: 'queen',
  r: 'rook',
  b: 'bishop',
  n: 'knight',
  p: 'pawn',
};

function nameOf(piece: string): string {
  if (piece === ERASER) return 'empty';
  const side = piece === piece.toUpperCase() ? 'White' : 'Black';
  return `${side} ${names[piece.toLowerCase()]}`;
}

function typeOf(piece: string): PieceType {
  const side = piece === piece.toUpperCase() ? 'w' : 'b';
  return `${side}${piece.toUpperCase()}` as PieceType;
}

type PositionStepProps = {
  draft: Draft;
  onChange: (draft: Draft) => void;
  onDone: () => void;
};

/** Checks and corrects a position: pick a piece, then tap its squares. */
export function PositionStep({ draft, onChange, onDone }: PositionStepProps) {
  const { width, height } = useWindowDimensions();
  const [tool, setTool] = useState('K');
  const [isPhotoShown, setIsPhotoShown] = useState(false);
  const { pieces, bottom, sideToMove, unsure, photo } = draft;

  const boardWidth = Math.floor(Math.min(width, height * 0.46) / 8) * 8;
  const isEmpty = pieces === EMPTY_BOARD;
  const problem = isEmpty ? null : findProblem(pieces, sideToMove);

  function tapSquare(index: number) {
    onChange({
      ...draft,
      pieces: putPiece(pieces, index, tool),
      unsure: unsure.filter((other) => other !== index),
    });
  }

  let status = 'Pick a piece, then tap its squares.';
  if (problem) status = problem;
  else if (unsure.length > 0) {
    status = `Compare the marked ${unsure.length === 1 ? 'square' : 'squares'} with your picture.`;
  } else if (photo) status = 'Compare the board with your picture.';

  return (
    <>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={[styles.board, { width: boardWidth }]}>
          {Array.from({ length: 64 }, (_, place) => {
            const index = bottom === 'white' ? place : 63 - place;
            const square = squareAt(index);
            const piece = pieces[index];
            const isUnsure = unsure.includes(index);
            return (
              <Pressable
                key={place}
                accessibilityRole="button"
                accessibilityLabel={`${square}, ${nameOf(piece)}${isUnsure ? ', please check' : ''}`}
                onPress={() => tapSquare(index)}
                style={{
                  width: boardWidth / 8,
                  height: boardWidth / 8,
                  backgroundColor: isLightSquare(square)
                    ? colors.squareLight
                    : colors.squareDark,
                }}
              >
                {isUnsure && <View style={styles.unsure} />}
                <SquareLabels square={square} orientation={bottom} />
                {piece !== ERASER && (
                  <Piece type={typeOf(piece)} size={boardWidth / 8} />
                )}
              </Pressable>
            );
          })}
          {photo && isPhotoShown && (
            <Photo photo={photo} boardWidth={boardWidth} />
          )}
        </View>

        <View style={styles.status}>
          <Text
            style={[styles.text, problem !== null && styles.problem]}
            accessibilityLiveRegion="polite"
          >
            {status}
          </Text>
          {photo && (
            <>
              <IconButton
                icon="compare"
                color={colors.accent}
                label="Show your picture"
                isActive={isPhotoShown}
                onPress={() => setIsPhotoShown(!isPhotoShown)}
              />
              <IconButton
                icon="swap-vert"
                color={colors.accent}
                label={`The picture shows ${bottom === 'white' ? 'Black' : 'White'} at the bottom`}
                onPress={() =>
                  onChange({
                    ...draft,
                    pieces: turnAround(pieces),
                    bottom: bottom === 'white' ? 'black' : 'white',
                    unsure: unsure.map((index) => 63 - index),
                  })
                }
              />
            </>
          )}
        </View>

        <View style={styles.palette}>
          {rows.map((row) => (
            <View key={row} style={styles.row}>
              {[...row].map((piece) => (
                <Tool
                  key={piece}
                  label={nameOf(piece)}
                  isActive={piece === tool}
                  onPress={() => setTool(piece)}
                >
                  <Piece type={typeOf(piece)} size={40} />
                </Tool>
              ))}
              {row === rows[0] ? (
                <Tool
                  label="Eraser"
                  isActive={tool === ERASER}
                  onPress={() => setTool(ERASER)}
                >
                  <MaterialIcons
                    name="backspace"
                    size={24}
                    color={colors.text}
                  />
                </Tool>
              ) : (
                <Tool
                  label="Clear the board"
                  isActive={false}
                  onPress={
                    isEmpty
                      ? undefined
                      : () =>
                          onChange({
                            ...draft,
                            pieces: EMPTY_BOARD,
                            unsure: [],
                          })
                  }
                >
                  <MaterialIcons
                    name="delete-outline"
                    size={26}
                    color={colors.text}
                  />
                </Tool>
              )}
            </View>
          ))}
        </View>

        <View style={styles.sides} accessibilityRole="radiogroup">
          {(['white', 'black'] as const).map((side) => (
            <Pressable
              key={side}
              accessibilityRole="radio"
              accessibilityState={{ checked: side === sideToMove }}
              onPress={() => onChange({ ...draft, sideToMove: side })}
              style={({ pressed }) => [
                styles.side,
                (pressed || side === sideToMove) && styles.active,
              ]}
            >
              <Text
                style={[
                  styles.sideLabel,
                  side === sideToMove && styles.sideLabelActive,
                ]}
              >
                {side === 'white' ? 'White to move' : 'Black to move'}
              </Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>
      <View style={styles.action}>
        <TextButton
          label="Continue"
          description="Continue to the solution"
          onPress={isEmpty || problem ? undefined : onDone}
        />
      </View>
    </>
  );
}

type PhotoProps = { photo: ReadBoard['photo']; boardWidth: number };

/** Lies exactly above the board, so that switching shows every difference. */
function Photo({ photo, boardWidth }: PhotoProps) {
  const size = boardWidth / (1 - 2 * photo.edge);
  const offset = -photo.edge * size;
  return (
    <View style={styles.photo} pointerEvents="none">
      <Image
        source={{ uri: photo.uri }}
        style={{ width: size, height: size, left: offset, top: offset }}
        accessibilityLabel="The board in your picture"
      />
    </View>
  );
}

type ToolProps = {
  label: string;
  isActive: boolean;
  /** Without a handler the tool is disabled. */
  onPress?: () => void;
  children: ReactNode;
};

function Tool({ label, isActive, onPress, children }: ToolProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: isActive, disabled: !onPress }}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [
        styles.tool,
        (pressed || isActive) && styles.active,
        !onPress && styles.disabled,
      ]}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: { alignItems: 'center', gap: 12, paddingBottom: 12 },
  board: { flexDirection: 'row', flexWrap: 'wrap' },
  unsure: { ...StyleSheet.absoluteFill, backgroundColor: colors.hint },
  photo: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
  status: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 48,
    paddingLeft: 20,
    paddingRight: 12,
  },
  text: {
    flex: 1,
    color: colors.text,
    fontFamily: fonts.medium,
    fontSize: 16,
    lineHeight: 22,
  },
  problem: { color: colors.error },
  palette: {
    alignSelf: 'stretch',
    maxWidth: 480,
    marginHorizontal: 12,
    padding: 6,
    borderRadius: 20,
    backgroundColor: colors.surface,
  },
  row: { flexDirection: 'row' },
  tool: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  active: { backgroundColor: colors.selectedTool },
  disabled: { opacity: 0.35 },
  sides: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    maxWidth: 480,
    marginHorizontal: 12,
    padding: 4,
    borderRadius: 24,
    backgroundColor: colors.surface,
  },
  side: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
  },
  sideLabel: {
    color: colors.textMuted,
    fontFamily: fonts.bold,
    fontSize: 16,
  },
  sideLabelActive: { color: colors.text },
  action: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 12 },
});
