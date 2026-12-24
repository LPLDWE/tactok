import { useEffect, useEffectEvent, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import Svg, { Polygon } from 'react-native-svg';
import { colors, fonts } from '../../theme';
import { Picture } from './pickPicture';
import { Reader, ReaderHandle } from './Reader';

/** Below this, the player should have a look at the square. */
const SURE = 0.8;

const NO_BOARD =
  'No board found. The whole board has to be in the picture, sharp and seen from above.';

/** The four corners of a board, as a share of the picture. */
type Corners = { x: number; y: number }[];

export type ReadBoard = {
  /** As they are in the picture, see lib/position. */
  pieces: string;
  /** The squares that were hard to read. */
  unsure: number[];
  photo: { uri: string; edge: number };
};

type PictureStepProps = {
  picture: Picture;
  onRead: (board: ReadBoard) => void;
  onFail: (message: string) => void;
};

/** Looks for boards in a picture. If there are several, the player picks one. */
export function PictureStep({ picture, onRead, onFail }: PictureStepProps) {
  const window = useWindowDimensions();
  const reader = useRef<ReaderHandle>(null);
  const [boards, setBoards] = useState<Corners[]>([]);
  const [chosen, setChosen] = useState<number | null>(null);

  function fail(error: unknown) {
    console.warn('Could not read the picture', error);
    onFail('This picture could not be read. Try another one.');
  }

  async function read(index: number) {
    setChosen(index);
    try {
      const { pieces, certainty, image, edge } = (await reader.current!.run(
        'readBoard',
        { argument: index },
      )) as {
        pieces: string;
        certainty: number[];
        image: string;
        edge: number;
      };
      const unsure = certainty.flatMap((value, i) => (value < SURE ? [i] : []));
      onRead({ pieces, unsure, photo: { uri: image, edge } });
    } catch (error) {
      fail(error);
    }
  }

  const find = useEffectEvent(async () => {
    try {
      const found = (await reader.current!.run('findBoards', {
        base64: picture.base64,
      })) as Corners[];
      if (found.length === 0) return onFail(NO_BOARD);
      setBoards(found);
      if (found.length === 1) await read(0);
    } catch (error) {
      fail(error);
    }
  });

  useEffect(() => {
    find();
  }, [picture]);

  // Some systems do not know the size of a picture.
  const ratio =
    picture.width && picture.height ? picture.width / picture.height : 0.75;
  const width = Math.min(window.width - 40, window.height * 0.62 * ratio);
  const height = width / ratio;
  const isChoosing = boards.length > 1 && chosen === null;

  return (
    <View style={styles.step}>
      <View style={[styles.picture, { width, height }]}>
        <Image
          source={{ uri: picture.uri }}
          style={StyleSheet.absoluteFill}
          accessibilityLabel="Your picture"
        />
        <Svg
          width={width}
          height={height}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        >
          {boards.map((corners, index) => (
            <Polygon
              key={index}
              points={corners
                .map(({ x, y }) => `${x * width},${y * height}`)
                .join(' ')}
              fill={colors.accent}
              fillOpacity={index === chosen ? 0.35 : 0.12}
              stroke={colors.accent}
              strokeWidth={3}
              strokeLinejoin="round"
            />
          ))}
        </Svg>
        {isChoosing &&
          boards.map((corners, index) => {
            const xs = corners.map(({ x }) => x * width);
            const ys = corners.map(({ y }) => y * height);
            const left = Math.min(...xs);
            const top = Math.min(...ys);
            return (
              <Pressable
                key={index}
                accessibilityRole="button"
                accessibilityLabel={`Board ${index + 1} of ${boards.length}`}
                onPress={() => read(index)}
                style={{
                  position: 'absolute',
                  left,
                  top,
                  width: Math.max(...xs) - left,
                  height: Math.max(...ys) - top,
                }}
              />
            );
          })}
      </View>
      <View style={styles.status} accessibilityLiveRegion="polite">
        {!isChoosing && <ActivityIndicator color={colors.accent} />}
        <Text style={styles.text}>
          {isChoosing
            ? `${boards.length} boards found. Tap the one you want.`
            : boards.length > 0
              ? 'Reading the pieces'
              : 'Looking for the board'}
        </Text>
      </View>
      <Reader page="board" ref={reader} />
    </View>
  );
}

const styles = StyleSheet.create({
  step: { flex: 1, alignItems: 'center', paddingTop: 12, gap: 20 },
  picture: {
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: colors.surface,
  },
  status: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 20,
  },
  text: {
    flexShrink: 1,
    color: colors.text,
    fontFamily: fonts.medium,
    fontSize: 18,
    lineHeight: 26,
  },
});
